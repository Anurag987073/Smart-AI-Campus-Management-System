import Subject from '../models/Subject.js';
import Student from '../models/Student.js';
import Timetable from '../models/Timetable.js';
import Attendance from '../models/Attendance.js';
import Complaint from '../models/Complaint.js';
import Announcement from '../models/Announcement.js';
import Assignment from '../models/Assignment.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { httpError } from '../utils/httpError.js';
import { getFacultyProfile } from '../utils/profiles.js';
import { todayISO, toUTCDate, isValidISO, weekdayOfISO, toISO } from '../utils/dates.js';
import { subjectStudentRows } from '../services/attendanceService.js';
import { complaintWithHistory, changeStatus } from '../services/complaintService.js';
import { notifyUsers } from '../utils/notify.js';

const ok = (res, data, status = 200) => res.status(status).json({ success: true, data });

const mySubjects = (faculty) => Subject.find({ faculty: faculty._id }).populate('department', 'name code').sort('code').lean();

// Faculty may only touch subjects assigned to them - checked on every request
const ownSubject = async (faculty, subjectId) => {
  const s = await Subject.findOne({ _id: subjectId, faculty: faculty._id });
  if (!s) throw httpError(403, 'This subject is not assigned to you');
  return s;
};

export const dashboard = asyncHandler(async (req, res) => {
  const faculty = await getFacultyProfile(req);
  const subjects = await mySubjects(faculty);
  const ids = subjects.map((s) => s._id);
  const today = todayISO();

  const [timetable, markedToday, studentCount, rows, complaints, openComplaints, announcements] = await Promise.all([
    Timetable.find({ subject: { $in: ids }, day: weekdayOfISO(today) }).populate('subject', 'name code').sort('startTime').lean(),
    Attendance.find({ subject: { $in: ids }, date: toUTCDate(today) }).select('subject slot').lean(),
    Student.countDocuments({ enrolledSubjects: { $in: ids } }),
    subjectStudentRows(subjects),
    Complaint.find({ assignedTo: req.user._id }).sort('-updatedAt').limit(5).select('complaintId title status priority').lean(),
    Complaint.countDocuments({ assignedTo: req.user._id, status: { $nin: ['Resolved', 'Rejected'] } }),
    Announcement.find({ $or: [{ audience: { $in: ['all', 'faculty'] }, subject: null }, { createdBy: req.user._id }] }).sort('-createdAt').limit(4).populate('createdBy', 'name').lean(),
  ]);

  const withData = rows.filter((r) => r.conducted > 0);
  const summary = subjects.map((s) => {
    const r = withData.filter((x) => String(x.subject._id) === String(s._id));
    const avg = r.length ? Math.round((r.reduce((a, x) => a + x.percentage, 0) / r.length) * 10) / 10 : 0;
    return { _id: s._id, code: s.code, name: s.name, average: avg, students: rows.filter((x) => String(x.subject._id) === String(s._id)).length };
  });
  const below = withData.filter((r) => !r.meetsRequirement).sort((a, b) => a.percentage - b.percentage);

  ok(res, {
    totals: { students: studentCount, subjects: subjects.length, todaysClasses: timetable.length, below: below.length, openComplaints },
    todaysClasses: timetable.map((t) => ({ ...t, marked: markedToday.some((m) => String(m.subject) === String(t.subject._id) && m.slot === t.startTime) })),
    attendanceSummary: summary,
    studentsBelow: below.slice(0, 6),
    complaints, announcements,
  });
});

export const subjects = asyncHandler(async (req, res) => {
  const faculty = await getFacultyProfile(req);
  const subs = await mySubjects(faculty);
  const tt = await Timetable.find({ subject: { $in: subs.map((s) => s._id) } }).sort('day startTime').lean();
  const counts = await Student.aggregate([{ $unwind: '$enrolledSubjects' }, { $match: { enrolledSubjects: { $in: subs.map((s) => s._id) } } }, { $group: { _id: '$enrolledSubjects', n: { $sum: 1 } } }]);
  ok(res, subs.map((s) => ({ ...s, timetable: tt.filter((t) => String(t.subject) === String(s._id)), studentCount: counts.find((c) => String(c._id) === String(s._id))?.n || 0 })));
});

// Read-only view of students in my subjects (no edit rights over student accounts)
export const students = asyncHandler(async (req, res) => {
  const faculty = await getFacultyProfile(req);
  const subs = await mySubjects(faculty);
  const rows = await subjectStudentRows(subs);
  ok(res, rows);
});

export const timetable = asyncHandler(async (req, res) => {
  const faculty = await getFacultyProfile(req);
  const subs = await mySubjects(faculty);
  ok(res, await Timetable.find({ subject: { $in: subs.map((s) => s._id) } }).populate('subject', 'name code').sort('day startTime').lean());
});

/* ---------------- Attendance ---------------- */
export const getAttendance = asyncHandler(async (req, res) => {
  const faculty = await getFacultyProfile(req);
  const subject = await ownSubject(faculty, req.query.subject);
  const date = req.query.date || todayISO();
  if (!isValidISO(date)) throw httpError(400, 'Invalid date');

  const [slotsTT, taken, enrolled] = await Promise.all([
    Timetable.find({ subject: subject._id, day: weekdayOfISO(date) }).sort('startTime').lean(),
    Attendance.find({ subject: subject._id, date: toUTCDate(date) }).lean(),
    Student.find({ enrolledSubjects: subject._id }).populate('user', 'name').sort('rollNumber').lean(),
  ]);
  const slots = [...slotsTT.map((t) => ({ key: t.startTime, label: `${t.startTime} - ${t.endTime}`, room: t.room })), { key: 'extra', label: 'Extra lecture' }];
  const slot = req.query.slot && slots.some((s) => s.key === req.query.slot) ? req.query.slot : slots[0].key;
  const existing = taken.find((t) => t.slot === slot);
  const statusOf = new Map((existing?.records || []).map((r) => [String(r.student), r.status]));

  ok(res, {
    subject: { _id: subject._id, name: subject.name, code: subject.code },
    date, slot,
    slots: slots.map((s) => ({ ...s, marked: taken.some((t) => t.slot === s.key) })),
    existing: Boolean(existing),
    students: enrolled.map((s) => ({ _id: s._id, name: s.user?.name, rollNumber: s.rollNumber, status: statusOf.get(String(s._id)) || null })),
    history: (existing?.history || []).slice(-10).reverse(),
  });
});

export const saveAttendance = asyncHandler(async (req, res) => {
  const faculty = await getFacultyProfile(req);
  const { subject: subjectId, date, slot = 'extra', records, reason } = req.body;
  const subject = await ownSubject(faculty, subjectId);
  if (!isValidISO(date)) throw httpError(400, 'Invalid date');
  if (date > todayISO()) throw httpError(400, 'Attendance cannot be marked for a future date');
  if (subject.semesterStartDate && date < toISO(subject.semesterStartDate)) throw httpError(400, 'Date is before the semester start');

  const enrolled = await Student.find({ enrolledSubjects: subject._id }).select('_id');
  const enrolledIds = new Set(enrolled.map((s) => String(s._id)));
  const seen = new Set();
  for (const r of records) {
    if (!enrolledIds.has(String(r.student))) throw httpError(400, 'One or more students are not enrolled in this subject');
    if (seen.has(String(r.student))) throw httpError(400, 'Duplicate student in attendance list');
    seen.add(String(r.student));
  }
  if (seen.size !== enrolledIds.size) throw httpError(400, 'Mark attendance for every enrolled student');

  const day = toUTCDate(date);
  const existing = await Attendance.findOne({ subject: subject._id, date: day, slot });

  if (!existing) {
    const doc = await Attendance.create({ subject: subject._id, faculty: faculty._id, date: day, slot, records });
    return ok(res, { _id: doc._id, created: true }, 201);
  }

  // Editing a saved register needs a reason, and every change is written to the audit history
  if (!reason?.trim()) throw httpError(400, 'A reason is required to update saved attendance');
  const before = new Map(existing.records.map((r) => [String(r.student), r.status]));
  const changes = records.filter((r) => before.get(String(r.student)) !== r.status).map((r) => ({ student: r.student, from: before.get(String(r.student)), to: r.status }));
  if (!changes.length) return ok(res, { _id: existing._id, unchanged: true });
  existing.records = records;
  existing.history.push({ editedBy: req.user._id, reason: reason.trim(), changes });
  await existing.save();
  ok(res, { _id: existing._id, updated: true, changes: changes.length });
});

export const attendanceReport = asyncHandler(async (req, res) => {
  const faculty = await getFacultyProfile(req);
  const subs = req.query.subject ? [await ownSubject(faculty, req.query.subject)] : await mySubjects(faculty);
  let rows = await subjectStudentRows(subs);
  if (req.query.below === 'true') rows = rows.filter((r) => r.conducted > 0 && !r.meetsRequirement);
  ok(res, rows);
});

/* ---------------- Complaints assigned to me ---------------- */
export const complaints = asyncHandler(async (req, res) => {
  const data = await Complaint.find({ assignedTo: req.user._id })
    .populate({ path: 'student', select: 'rollNumber user', populate: { path: 'user', select: 'name' } }).populate('department', 'name')
    .sort('-updatedAt').lean();
  ok(res, data);
});

export const getComplaint = asyncHandler(async (req, res) => {
  const c = await complaintWithHistory({ _id: req.params.id, assignedTo: req.user._id });
  if (!c) throw httpError(404, 'Complaint not found');
  ok(res, c);
});

export const updateComplaint = asyncHandler(async (req, res) => {
  const c = await Complaint.findOne({ _id: req.params.id, assignedTo: req.user._id });
  if (!c) throw httpError(404, 'Complaint not found');
  const { status, comment } = req.body;
  if (['Resolved', 'Rejected'].includes(c.status)) throw httpError(409, 'This complaint is already closed');
  if (!comment?.trim()) throw httpError(400, 'Add a progress or resolution comment');
  const student = await Student.findById(c.student).select('user');
  await changeStatus(c, status, req.user, comment.trim(), { notifyStudentUserId: student?.user });
  ok(res, await complaintWithHistory({ _id: c._id }));
});

/* ---------------- Announcements (for my classes) ---------------- */
export const listAnnouncements = asyncHandler(async (req, res) => {
  const data = await Announcement.find({ $or: [{ audience: { $in: ['all', 'faculty'] }, subject: null }, { createdBy: req.user._id }] })
    .populate('createdBy', 'name role').populate('subject', 'name code').sort('-createdAt').limit(60).lean();
  ok(res, data);
});

export const createAnnouncement = asyncHandler(async (req, res) => {
  const faculty = await getFacultyProfile(req);
  const subject = await ownSubject(faculty, req.body.subject);
  const a = await Announcement.create({ title: req.body.title, body: req.body.body, audience: 'students', subject: subject._id, createdBy: req.user._id });
  const students = await Student.find({ enrolledSubjects: subject._id }).select('user');
  await notifyUsers(students.map((s) => s.user), { title: `${subject.code}: ${a.title}`, message: a.body.slice(0, 120), type: 'announcement', link: '/announcements' });
  ok(res, a, 201);
});

export const deleteAnnouncement = asyncHandler(async (req, res) => {
  const a = await Announcement.findOneAndDelete({ _id: req.params.id, createdBy: req.user._id });
  if (!a) throw httpError(404, 'Announcement not found');
  ok(res, { _id: req.params.id });
});

/* ---------------- Assignments ---------------- */
export const listAssignments = asyncHandler(async (req, res) => {
  const faculty = await getFacultyProfile(req);
  ok(res, await Assignment.find({ createdBy: faculty._id }).populate('subject', 'name code').sort('-createdAt').lean());
});

export const createAssignment = asyncHandler(async (req, res) => {
  const faculty = await getFacultyProfile(req);
  const subject = await ownSubject(faculty, req.body.subject);
  const a = await Assignment.create({
    title: req.body.title, description: req.body.description, subject: subject._id, createdBy: faculty._id, dueDate: req.body.dueDate,
    file: req.file ? `/uploads/${req.file.filename}` : '', fileName: req.file ? req.file.originalname : '',
  });
  const students = await Student.find({ enrolledSubjects: subject._id }).select('user');
  await notifyUsers(students.map((s) => s.user), { title: `New assignment in ${subject.code}`, message: a.title, type: 'assignment', link: '/student/assignments' });
  ok(res, a, 201);
});

export const deleteAssignment = asyncHandler(async (req, res) => {
  const faculty = await getFacultyProfile(req);
  const a = await Assignment.findOneAndDelete({ _id: req.params.id, createdBy: faculty._id });
  if (!a) throw httpError(404, 'Assignment not found');
  ok(res, { _id: req.params.id });
});
