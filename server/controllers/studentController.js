import Complaint from '../models/Complaint.js';
import Announcement from '../models/Announcement.js';
import Timetable from '../models/Timetable.js';
import Attendance from '../models/Attendance.js';
import Assignment from '../models/Assignment.js';
import Department from '../models/Department.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { httpError } from '../utils/httpError.js';
import { getStudentProfile } from '../utils/profiles.js';
import { todayISO, toUTCDate, weekdayOfISO } from '../utils/dates.js';
import { buildStudentAnalysis } from '../services/attendanceService.js';
import { classifyComplaint } from '../services/aiClassifier.js';
import { nextComplaintId, logHistory, complaintWithHistory, changeStatus } from '../services/complaintService.js';
import { notifyRole, notifyUsers } from '../utils/notify.js';
import { STATUSES } from '../utils/constants.js';
import User from '../models/User.js';

const ok = (res, data, status = 200) => res.status(status).json({ success: true, data });

const announcementFilter = (student) => ({
  $or: [{ subject: null, audience: { $in: ['all', 'students'] } }, { subject: { $in: student.enrolledSubjects } }],
});

const timetableFor = (student) =>
  Timetable.find({ subject: { $in: student.enrolledSubjects } })
    .populate({ path: 'subject', select: 'name code faculty', populate: { path: 'faculty', select: 'user', populate: { path: 'user', select: 'name' } } })
    .sort('day startTime').lean();

export const dashboard = asyncHandler(async (req, res) => {
  const student = await getStudentProfile(req);
  const today = todayISO();
  const now = new Intl.DateTimeFormat('en-GB', { timeZone: process.env.APP_TIMEZONE || 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());

  const [analysis, tt, announcements, complaints, statusAgg, profile] = await Promise.all([
    buildStudentAnalysis(student),
    timetableFor(student),
    Announcement.find(announcementFilter(student)).sort('-createdAt').limit(4).populate('createdBy', 'name').lean(),
    Complaint.find({ student: student._id }).sort('-createdAt').limit(5).select('complaintId title status priority createdAt').lean(),
    Complaint.aggregate([{ $match: { student: student._id } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    student.populate('department', 'name code'),
  ]);

  const todays = tt.filter((t) => t.day === weekdayOfISO(today));
  const upcoming = todays.filter((t) => t.endTime > now);
  const pending = statusAgg.filter((s) => !['Resolved', 'Rejected'].includes(s._id)).reduce((a, s) => a + s.count, 0);

  ok(res, {
    profile: { name: req.user.name, rollNumber: student.rollNumber, semester: student.semester, section: student.section, department: profile.department },
    overall: analysis.overall, config: analysis.config,
    subjects: analysis.subjects, below: analysis.below,
    todaysClasses: todays, upcomingCount: upcoming.length, upcoming: upcoming.slice(0, 4), nowTime: now,
    announcements, complaints,
    complaintSummary: STATUSES.map((s) => ({ name: s, value: statusAgg.find((x) => x._id === s)?.count || 0 })),
    totals: { subjects: analysis.subjects.length, pendingComplaints: pending, upcomingClasses: upcoming.length },
  });
});

export const profile = asyncHandler(async (req, res) => {
  const student = await getStudentProfile(req);
  await student.populate([{ path: 'department', select: 'name code' }, { path: 'enrolledSubjects', select: 'name code credits' }]);
  ok(res, { name: req.user.name, email: req.user.email, phone: req.user.phone, rollNumber: student.rollNumber, semester: student.semester, section: student.section, department: student.department, subjects: student.enrolledSubjects });
});

export const attendance = asyncHandler(async (req, res) => {
  const student = await getStudentProfile(req);
  const analysis = await buildStudentAnalysis(student);
  let log = null;
  if (req.query.subject) {
    if (!student.enrolledSubjects.some((s) => String(s) === req.query.subject)) throw httpError(403, 'You are not enrolled in this subject');
    const docs = await Attendance.find({ subject: req.query.subject, 'records.student': student._id }).sort('-date').limit(120).select('date slot records.$').lean();
    log = docs.map((d) => ({ date: d.date, slot: d.slot, status: d.records[0].status }));
  }
  ok(res, { overall: analysis.overall, subjects: analysis.subjects, log });
});

export const attendanceAnalysis = asyncHandler(async (req, res) => {
  ok(res, await buildStudentAnalysis(await getStudentProfile(req)));
});

export const timetable = asyncHandler(async (req, res) => {
  ok(res, { today: weekdayOfISO(todayISO()), entries: await timetableFor(await getStudentProfile(req)) });
});

export const announcements = asyncHandler(async (req, res) => {
  const student = await getStudentProfile(req);
  ok(res, await Announcement.find(announcementFilter(student)).sort('-createdAt').limit(60).populate('createdBy', 'name role').populate('subject', 'name code').lean());
});

export const assignments = asyncHandler(async (req, res) => {
  const student = await getStudentProfile(req);
  ok(res, await Assignment.find({ subject: { $in: student.enrolledSubjects } }).populate('subject', 'name code').sort('dueDate').lean());
});

/* ---------------- Complaints ---------------- */
export const createComplaint = asyncHandler(async (req, res) => {
  const student = await getStudentProfile(req);
  const { title, description, location } = req.body;

  // AI/keyword suggestion is stored for the admin to review; it never assigns anything by itself
  const ai = await classifyComplaint({ title, description });
  const category = req.body.category || ai.category;
  const priority = req.body.priority || ai.priority;

  const complaint = await Complaint.create({
    complaintId: await nextComplaintId(),
    student: student._id, title, description, location, category, priority,
    image: req.file ? `/uploads/${req.file.filename}` : '',
    status: 'Submitted',
    ai: { category: ai.category, priority: ai.priority, department: ai.department, summary: ai.summary, suggestedAction: ai.suggestedAction, source: ai.source, reviewed: false },
  });
  await logHistory(complaint._id, 'Submitted', req.user._id, 'Complaint submitted');
  await notifyRole('admin', { title: `New complaint ${complaint.complaintId}`, message: `${title} (${category})`, type: 'complaint', link: '/admin/complaints' });
  ok(res, complaint, 201);
});

export const listComplaints = asyncHandler(async (req, res) => {
  const student = await getStudentProfile(req);
  const filter = { student: student._id };
  if (STATUSES.includes(req.query.status)) filter.status = req.query.status;
  ok(res, await Complaint.find(filter).populate('department', 'name').populate('assignedTo', 'name').sort('-createdAt').lean());
});

export const getComplaint = asyncHandler(async (req, res) => {
  const student = await getStudentProfile(req);
  const c = await complaintWithHistory({ _id: req.params.id, student: student._id }); // ownership enforced in the query
  if (!c) throw httpError(404, 'Complaint not found');
  delete c.ai; // AI suggestions are for admins only
  ok(res, c);
});

export const reopenComplaint = asyncHandler(async (req, res) => {
  const student = await getStudentProfile(req);
  const c = await Complaint.findOne({ _id: req.params.id, student: student._id });
  if (!c) throw httpError(404, 'Complaint not found');
  if (!['Resolved', 'Rejected'].includes(c.status)) throw httpError(409, 'Only resolved or rejected complaints can be reopened');
  await changeStatus(c, 'Reopened', req.user, req.body.reason.trim());
  const targets = c.assignedTo ? [c.assignedTo] : (await User.find({ role: 'admin' }).select('_id')).map((u) => u._id);
  await notifyUsers(targets, { title: `Complaint ${c.complaintId} reopened`, message: req.body.reason.slice(0, 120), type: 'complaint', link: '/admin/complaints' });
  ok(res, c);
});

export const complaintFeedback = asyncHandler(async (req, res) => {
  const student = await getStudentProfile(req);
  const c = await Complaint.findOne({ _id: req.params.id, student: student._id });
  if (!c) throw httpError(404, 'Complaint not found');
  if (c.status !== 'Resolved') throw httpError(409, 'Feedback can be given after a complaint is resolved');
  if (c.feedback?.rating) throw httpError(409, 'Feedback already submitted');
  c.feedback = { rating: Number(req.body.rating), comment: req.body.comment || '', at: new Date() };
  await c.save();
  ok(res, c);
});

export const supportDepartments = asyncHandler(async (req, res) => ok(res, await Department.find({ type: 'support' }).select('name').lean()));
