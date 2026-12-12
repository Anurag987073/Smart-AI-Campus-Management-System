import Complaint from '../models/Complaint.js';
import ComplaintHistory from '../models/ComplaintHistory.js';
import Student from '../models/Student.js';
import Faculty from '../models/Faculty.js';
import Subject from '../models/Subject.js';
import Department from '../models/Department.js';
import User from '../models/User.js';
import Attendance from '../models/Attendance.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { httpError } from '../utils/httpError.js';
import { CATEGORIES, STATUSES, PRIORITIES } from '../utils/constants.js';
import { complaintWithHistory, changeStatus } from '../services/complaintService.js';
import { notifyUsers } from '../utils/notify.js';
import { subjectStudentRows, overallAverage } from '../services/attendanceService.js';
import { toCSV } from '../utils/csv.js';

const ok = (res, data) => res.json({ success: true, data });

/* ---------------- Dashboard ---------------- */
export const dashboard = asyncHandler(async (req, res) => {
  const [students, faculty, departments, subjects, complaints, pending, resolved, avgAttendance] = await Promise.all([
    Student.countDocuments(), Faculty.countDocuments(), Department.countDocuments({ type: 'academic' }), Subject.countDocuments(),
    Complaint.countDocuments(), Complaint.countDocuments({ status: { $in: ['Submitted', 'Pending', 'Assigned', 'In Progress', 'Reopened'] } }),
    Complaint.countDocuments({ status: 'Resolved' }), overallAverage(),
  ]);

  const [byStatus, byCategory, perSubject, recent, recentUsers] = await Promise.all([
    Complaint.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Complaint.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
    Attendance.aggregate([
      { $unwind: '$records' },
      { $group: { _id: '$subject', total: { $sum: 1 }, present: { $sum: { $cond: [{ $eq: ['$records.status', 'present'] }, 1, 0] } } } },
    ]),
    ComplaintHistory.find().sort('-createdAt').limit(8).populate('complaint', 'complaintId title').populate('changedBy', 'name role').lean(),
    User.find({ role: { $ne: 'admin' } }).sort('-createdAt').limit(4).select('name role createdAt').lean(),
  ]);

  const subjectDocs = await Subject.find({ _id: { $in: perSubject.map((p) => p._id) } }).select('code name').lean();
  const attendanceBySubject = perSubject
    .map((p) => ({ code: subjectDocs.find((s) => String(s._id) === String(p._id))?.code || '?', percentage: Math.round((p.present * 1000) / p.total) / 10 }))
    .sort((a, b) => a.percentage - b.percentage);

  const activities = [
    ...recent.filter((h) => h.complaint).map((h) => ({ at: h.createdAt, text: `${h.changedBy?.name || 'Someone'} marked ${h.complaint.complaintId} as ${h.status}` })),
    ...recentUsers.map((u) => ({ at: u.createdAt, text: `New ${u.role} account: ${u.name}` })),
  ].sort((a, b) => new Date(b.at) - new Date(a.at)).slice(0, 8);

  res.json({
    success: true,
    data: {
      counts: { students, faculty, departments, subjects, complaints, pending, resolved },
      avgAttendance,
      complaintsByStatus: STATUSES.map((s) => ({ name: s, value: byStatus.find((b) => b._id === s)?.count || 0 })),
      complaintsByCategory: byCategory.map((c) => ({ name: c._id.replace(' Issues', ''), value: c.count })),
      attendanceBySubject,
      activities,
    },
  });
});

/* ---------------- Complaints ---------------- */
export const listComplaints = asyncHandler(async (req, res) => {
  const { status, category, priority, q } = req.query;
  const filter = {};
  if (STATUSES.includes(status)) filter.status = status;
  if (CATEGORIES.includes(category)) filter.category = category;
  if (PRIORITIES.includes(priority)) filter.priority = priority;
  if (q) {
    const safe = String(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [{ complaintId: new RegExp(safe, 'i') }, { title: new RegExp(safe, 'i') }];
  }
  const data = await Complaint.find(filter)
    .populate({ path: 'student', select: 'rollNumber user', populate: { path: 'user', select: 'name' } })
    .populate('department', 'name').populate('assignedTo', 'name')
    .sort('-createdAt').limit(300).lean();
  ok(res, data);
});

export const getComplaint = asyncHandler(async (req, res) => {
  const c = await complaintWithHistory({ _id: req.params.id });
  if (!c) throw httpError(404, 'Complaint not found');
  ok(res, c);
});

// Admin reviews the AI suggestion and makes the final assignment
export const updateComplaint = asyncHandler(async (req, res) => {
  const c = await Complaint.findById(req.params.id);
  if (!c) throw httpError(404, 'Complaint not found');
  const { status, priority, category, department, assignedTo, comment } = req.body;
  const notes = [];

  if (priority && priority !== c.priority) { notes.push(`Priority ${c.priority} -> ${priority}`); c.priority = priority; }
  if (category && category !== c.category) { notes.push(`Category ${c.category} -> ${category}`); c.category = category; }
  if (department !== undefined) {
    if (department && !(await Department.exists({ _id: department, type: 'support' }))) throw httpError(400, 'Select a valid support department');
    if (String(c.department || '') !== String(department || '')) {
      c.department = department || null;
      if (department) notes.push(`Department: ${(await Department.findById(department)).name}`);
    }
  }
  let assignedUser = null;
  if (assignedTo !== undefined) {
    if (assignedTo) {
      assignedUser = await User.findOne({ _id: assignedTo, role: 'faculty', isActive: true });
      if (!assignedUser) throw httpError(400, 'Select a valid faculty member');
    }
    if (String(c.assignedTo || '') !== String(assignedTo || '')) {
      c.assignedTo = assignedTo || null;
      if (assignedUser) notes.push(`Assigned to ${assignedUser.name}`);
    }
  }
  if (c.ai?.source) c.ai.reviewed = true;

  let nextStatus = status && STATUSES.includes(status) ? status : c.status;
  if (!status && assignedUser && ['Submitted', 'Pending', 'Reopened'].includes(c.status)) nextStatus = 'Assigned';
  if (['Resolved', 'Rejected'].includes(nextStatus) && nextStatus !== c.status && !comment?.trim()) {
    throw httpError(400, `A comment is required to mark a complaint as ${nextStatus}`);
  }

  const studentDoc = await Student.findById(c.student).select('user');
  const text = [comment?.trim(), notes.join('; ')].filter(Boolean).join(' | ');
  if (nextStatus !== c.status || text) {
    await changeStatus(c, nextStatus, req.user, text, { notifyStudentUserId: studentDoc?.user });
  } else {
    await c.save();
  }
  if (assignedUser) {
    await notifyUsers([assignedUser._id], { title: `Complaint ${c.complaintId} assigned to you`, message: c.title, type: 'complaint', link: '/faculty/complaints' });
  }
  ok(res, await complaintWithHistory({ _id: c._id }));
});

export const complaintInsights = asyncHandler(async (req, res) => {
  const [topLocations, byPriority, awaitingReview, resolvedTimes, recurring, aiSource] = await Promise.all([
    Complaint.aggregate([{ $group: { _id: '$location', count: { $sum: 1 } } }, { $sort: { count: -1 } }, { $limit: 5 }]),
    Complaint.aggregate([{ $group: { _id: '$priority', count: { $sum: 1 } } }]),
    Complaint.countDocuments({ 'ai.source': { $exists: true }, 'ai.reviewed': false, status: { $in: ['Submitted', 'Pending'] } }),
    Complaint.aggregate([{ $match: { status: 'Resolved', 'resolution.resolvedAt': { $exists: true } } }, { $project: { ms: { $subtract: ['$resolution.resolvedAt', '$createdAt'] } } }, { $group: { _id: null, avg: { $avg: '$ms' } } }]),
    Complaint.aggregate([{ $group: { _id: { l: '$location', c: '$category' }, count: { $sum: 1 } } }, { $match: { count: { $gte: 2 } } }, { $sort: { count: -1 } }, { $limit: 3 }]),
    Complaint.aggregate([{ $group: { _id: '$ai.source', count: { $sum: 1 } } }]),
  ]);
  ok(res, {
    topLocations: topLocations.map((l) => ({ name: l._id, value: l.count })),
    byPriority: PRIORITIES.map((p) => ({ name: p, value: byPriority.find((b) => b._id === p)?.count || 0 })),
    awaitingAiReview: awaitingReview,
    avgResolutionHours: resolvedTimes[0] ? Math.round((resolvedTimes[0].avg / 36e5) * 10) / 10 : null,
    recurringIssues: recurring.map((r) => ({ location: r._id.l, category: r._id.c, count: r.count })),
    aiSource: aiSource.filter((s) => s._id).map((s) => ({ name: s._id, value: s.count })),
  });
});

/* ---------------- Reports ---------------- */
const attendanceRows = async (query) => {
  const filter = {};
  if (query.subject) filter._id = query.subject;
  if (query.department) filter.department = query.department;
  if (query.semester) filter.semester = Number(query.semester);
  const subjects = await Subject.find(filter).select('name code').lean();
  let rows = await subjectStudentRows(subjects);
  if (query.below === 'true') rows = rows.filter((r) => r.conducted > 0 && !r.meetsRequirement);
  return rows;
};

export const attendanceReport = asyncHandler(async (req, res) => {
  const rows = await attendanceRows(req.query);
  if (req.query.format === 'csv') {
    const csv = toCSV(rows, [
      { label: 'Roll Number', get: (r) => r.student.rollNumber }, { label: 'Student', get: (r) => r.student.name },
      { label: 'Subject', get: (r) => r.subject.name }, { label: 'Code', get: (r) => r.subject.code },
      { label: 'Conducted', get: (r) => r.conducted }, { label: 'Attended', get: (r) => r.attended },
      { label: 'Absent', get: (r) => r.absent }, { label: 'Percentage', get: (r) => r.percentage }, { label: 'Status', get: (r) => r.status },
    ]);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="attendance-report.csv"');
    return res.send(csv);
  }
  const withData = rows.filter((r) => r.conducted > 0);
  const summary = {
    records: rows.length,
    average: withData.length ? Math.round((withData.reduce((a, r) => a + r.percentage, 0) / withData.length) * 100) / 100 : 0,
    below: withData.filter((r) => !r.meetsRequirement).length,
  };
  ok(res, { summary, rows });
});

export const complaintReport = asyncHandler(async (req, res) => {
  const data = await Complaint.find().populate('department', 'name').populate('assignedTo', 'name')
    .populate({ path: 'student', select: 'rollNumber user', populate: { path: 'user', select: 'name' } }).sort('-createdAt').lean();
  const csv = toCSV(data, [
    { label: 'Complaint ID', get: (c) => c.complaintId }, { label: 'Student', get: (c) => c.student?.user?.name },
    { label: 'Roll Number', get: (c) => c.student?.rollNumber }, { label: 'Title', get: (c) => c.title },
    { label: 'Category', get: (c) => c.category }, { label: 'Location', get: (c) => c.location },
    { label: 'Priority', get: (c) => c.priority }, { label: 'Status', get: (c) => c.status },
    { label: 'Department', get: (c) => c.department?.name }, { label: 'Assigned To', get: (c) => c.assignedTo?.name },
    { label: 'Submitted', get: (c) => new Date(c.createdAt).toISOString().slice(0, 10) },
  ]);
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="complaint-report.csv"');
  res.send(csv);
});
