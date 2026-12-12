import Complaint from '../models/Complaint.js';
import Announcement from '../models/Announcement.js';
import ChatHistory from '../models/ChatHistory.js';
import { buildStudentAnalysis } from './attendanceService.js';
import { aiEnabled, getOpenAIClient } from './aiClassifier.js';

const STOP = new Set(['and', 'of', 'the', 'to', 'in', 'for', 'with', 'intro', 'introduction']);

const findSubject = (text, subjects) =>
  subjects.find((i) => {
    const name = i.subject.name.toLowerCase();
    if (text.includes(name) || text.includes(i.subject.code.toLowerCase())) return true;
    return name.split(/\W+/).some((w) => w.length >= 3 && !STOP.has(w) && new RegExp(`\\b${w}\\b`).test(text));
  });

const fmt = (i, p) =>
  i.conducted === 0
    ? `${i.subject.name}: no lectures conducted yet.`
    : `${i.subject.name}: ${i.percentage}% (${i.attended}/${i.conducted} lectures) - ${i.meetsRequirement ? `you can miss up to ${i.maxBunks} more` : `attend the next ${i.requiredLectures} in a row to reach ${p}%`}.`;

// Everything here is read with the authenticated student's own id, so the bot can only
// ever see that student's records.
export async function answerStudentQuestion(student, user, question) {
  const q = question.toLowerCase();
  const analysis = await buildStudentAnalysis(student);
  const p = analysis.config.required;
  const subj = findSubject(q, analysis.subjects);
  let intent = 'help';
  let facts;
  let reply;

  if (/complaint|ticket|cmp-/.test(q)) {
    intent = 'complaint';
    const idMatch = question.match(/CMP-\d{4}-\d{5}/i);
    const query = { student: student._id, ...(idMatch ? { complaintId: idMatch[0].toUpperCase() } : {}) };
    const list = await Complaint.find(query).sort('-createdAt').limit(idMatch ? 1 : 3).select('complaintId title status priority updatedAt').lean();
    facts = list;
    reply = list.length
      ? list.map((c) => `${c.complaintId} "${c.title}" is ${c.status} (priority ${c.priority}).`).join('\n')
      : idMatch ? `I could not find ${idMatch[0].toUpperCase()} among your complaints.` : 'You have not submitted any complaints yet.';
  } else if (/announcement|notice|news|circular/.test(q)) {
    intent = 'announcements';
    const list = await Announcement.find({
      $or: [{ subject: null, audience: { $in: ['all', 'students'] } }, { subject: { $in: student.enrolledSubjects } }],
    }).sort('-createdAt').limit(3).select('title body createdAt').lean();
    facts = list;
    reply = list.length ? list.map((a) => `${a.title}: ${a.body.slice(0, 120)}${a.body.length > 120 ? '...' : ''}`).join('\n') : 'There are no announcements right now.';
  } else if (/reach|required|need to attend|should i attend|must attend|how many.*attend/.test(q)) {
    intent = 'required';
    const list = subj ? [subj] : analysis.below;
    facts = list;
    reply = list.length ? list.map((i) => (i.meetsRequirement ? `${i.subject.name}: already at ${i.percentage}%, nothing needed.` : `${i.subject.name}: attend the next ${i.requiredLectures} lectures in a row to reach ${p}% (now ${i.percentage}%).`)).join('\n') : `All your subjects are at or above ${p}%.`;
  } else if (/miss|bunk|skip|afford|leave/.test(q)) {
    intent = 'bunks';
    const list = subj ? [subj] : analysis.subjects.filter((i) => i.conducted > 0);
    facts = list;
    reply = list.map((i) => (i.meetsRequirement ? `${i.subject.name}: you can miss up to ${i.maxBunks} more lecture${i.maxBunks === 1 ? '' : 's'} (now ${i.percentage}%).` : `${i.subject.name}: you are below ${p}% (${i.percentage}%), so no safe bunks - attend the next ${i.requiredLectures}.`)).join('\n');
  } else if (/below|less than|under|short|low|danger|risk/.test(q) && /attend|subject|75|%/.test(q)) {
    intent = 'below';
    facts = analysis.below;
    reply = analysis.below.length ? `Subjects below ${p}%:\n${analysis.below.map((i) => fmt(i, p)).join('\n')}` : `Good news - every subject is at or above ${p}%.`;
  } else if (/attendance|percent|%|present/.test(q)) {
    intent = 'attendance';
    facts = subj ? [subj] : { overall: analysis.overall, subjects: analysis.subjects };
    reply = subj ? fmt(subj, p) : `Your overall attendance is ${analysis.overall.percentage}%.\n${analysis.subjects.map((i) => fmt(i, p)).join('\n')}`;
  } else {
    reply = 'I can help with your attendance (e.g. "What is my attendance in Java?"), lectures you can miss or must attend to reach 75%, subjects below 75%, complaint status, and the latest announcements.';
  }

  // Optional: let OpenAI phrase the answer, but ONLY from the data already fetched above.
  if (aiEnabled() && intent !== 'help') {
    try {
      const client = await getOpenAIClient();
      const res = await client.chat.completions.create({
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        temperature: 0.2,
        max_tokens: 250,
        messages: [
          { role: 'system', content: 'You are a campus assistant. Answer the student briefly and in a friendly tone using ONLY the facts provided. If the facts do not answer the question, say so. Never invent numbers.' },
          { role: 'user', content: `Question: ${question}\nFacts: ${JSON.stringify(facts).slice(0, 6000)}\nDraft answer: ${reply}` },
        ],
      });
      reply = res.choices[0].message.content?.trim() || reply;
    } catch (e) {
      console.warn('Chat phrasing failed, using built-in answer:', e.message);
    }
  }

  await ChatHistory.findOneAndUpdate(
    { user: user._id },
    { $push: { messages: { $each: [{ role: 'user', content: question }, { role: 'assistant', content: reply }], $slice: -60 } } },
    { upsert: true }
  );
  return { intent, reply };
}
