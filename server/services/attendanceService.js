import mongoose from 'mongoose';
import Attendance from '../models/Attendance.js';
import Subject from '../models/Subject.js';
import Timetable from '../models/Timetable.js';
import Student from '../models/Student.js';
import { calculateAttendance, countRemainingLectures, getConfig } from './attendanceCalc.js';
import { todayISO, toUTCDate, toISO } from '../utils/dates.js';

const oid = (v) => new mongoose.Types.ObjectId(String(v));

// Map "subjectId:studentId" -> { conducted, attended }  (real DB records only)
export async function aggregateStats({ subjectIds, studentId = null }) {
  const pipeline = [{ $match: { subject: { $in: subjectIds.map(oid) } } }, { $unwind: '$records' }];
  if (studentId) pipeline.push({ $match: { 'records.student': oid(studentId) } });
  pipeline.push({
    $group: {
      _id: { s: '$subject', st: '$records.student' },
      conducted: { $sum: 1 },
      attended: { $sum: { $cond: [{ $eq: ['$records.status', 'present'] }, 1, 0] } },
    },
  });
  const rows = await Attendance.aggregate(pipeline);
  const map = new Map();
  rows.forEach((r) => map.set(`${r._id.s}:${r._id.st}`, { conducted: r.conducted, attended: r.attended }));
  return map;
}

// Full per-subject analysis for one student (dashboard, smart calculator, chatbot)
export async function buildStudentAnalysis(student) {
  const cfg = getConfig();
  const subjects = await Subject.find({ _id: { $in: student.enrolledSubjects } })
    .populate({ path: 'faculty', populate: { path: 'user', select: 'name' } })
    .sort('name')
    .lean();
  const ids = subjects.map((s) => s._id);
  const [stats, timetable] = await Promise.all([
    aggregateStats({ subjectIds: ids, studentId: student._id }),
    Timetable.find({ subject: { $in: ids } }).lean(),
  ]);

  const today = todayISO();
  const heldToday = await Attendance.find({ subject: { $in: ids }, date: toUTCDate(today), 'records.student': student._id })
    .select('subject').lean();
  const heldMap = new Map();
  heldToday.forEach((a) => heldMap.set(String(a.subject), (heldMap.get(String(a.subject)) || 0) + 1));

  const items = subjects.map((s) => {
    const st = stats.get(`${s._id}:${student._id}`) || { conducted: 0, attended: 0 };
    const entries = timetable.filter((t) => String(t.subject) === String(s._id));
    const remaining = s.semesterEndDate
      ? countRemainingLectures(entries, today, toISO(s.semesterEndDate), heldMap.get(String(s._id)) || 0)
      : null;
    return {
      subject: { _id: s._id, name: s.name, code: s.code, faculty: s.faculty?.user?.name || null },
      ...calculateAttendance(st, remaining, cfg),
    };
  });

  const totals = items.reduce((a, i) => ({ c: a.c + i.conducted, p: a.p + i.attended }), { c: 0, p: 0 });
  const overall = calculateAttendance({ conducted: totals.c, attended: totals.p }, null, cfg);
  return { config: cfg, overall, subjects: items, below: items.filter((i) => i.conducted > 0 && !i.meetsRequirement) };
}

// Rows for every (enrolled student x subject) pair for the given subjects
export async function subjectStudentRows(subjects) {
  const cfg = getConfig();
  const ids = subjects.map((s) => s._id);
  const [stats, students] = await Promise.all([
    aggregateStats({ subjectIds: ids }),
    Student.find({ enrolledSubjects: { $in: ids } }).populate('user', 'name email').populate('department', 'name code').lean(),
  ]);
  const rows = [];
  for (const sub of subjects) {
    for (const stu of students) {
      if (!stu.enrolledSubjects.some((e) => String(e) === String(sub._id))) continue;
      const st = stats.get(`${sub._id}:${stu._id}`) || { conducted: 0, attended: 0 };
      rows.push({
        student: { _id: stu._id, name: stu.user?.name, email: stu.user?.email, rollNumber: stu.rollNumber, semester: stu.semester, section: stu.section, department: stu.department },
        subject: { _id: sub._id, name: sub.name, code: sub.code },
        ...calculateAttendance(st, null, cfg),
      });
    }
  }
  return rows;
}

export async function overallAverage(subjectIds = null) {
  const match = subjectIds ? { subject: { $in: subjectIds.map(oid) } } : {};
  const [r] = await Attendance.aggregate([
    { $match: match }, { $unwind: '$records' },
    { $group: { _id: null, total: { $sum: 1 }, present: { $sum: { $cond: [{ $eq: ['$records.status', 'present'] }, 1, 0] } } } },
  ]);
  return r && r.total ? Math.round((r.present * 10000) / r.total) / 100 : 0;
}
