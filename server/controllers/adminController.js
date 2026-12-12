import User from '../models/User.js';
import Student from '../models/Student.js';
import Faculty from '../models/Faculty.js';
import Department from '../models/Department.js';
import Subject from '../models/Subject.js';
import Timetable from '../models/Timetable.js';
import Attendance from '../models/Attendance.js';
import Announcement from '../models/Announcement.js';
import Assignment from '../models/Assignment.js';
import Notification from '../models/Notification.js';
import ChatHistory from '../models/ChatHistory.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { httpError } from '../utils/httpError.js';
import { ROLES } from '../utils/constants.js';
import { notifyUsers } from '../utils/notify.js';

const DEFAULT_PASSWORD = process.env.DEFAULT_PASSWORD || 'Welcome@123';
const parseBool = (v) => v === true || v === 'true';
const ok = (res, data, status = 200) => res.status(status).json({ success: true, data });

/* ---------------- Students ---------------- */
const flattenStudent = (s) => ({
  _id: s._id, userId: s.user?._id, name: s.user?.name, email: s.user?.email, phone: s.user?.phone, isActive: s.user?.isActive,
  rollNumber: s.rollNumber, department: s.department, semester: s.semester, section: s.section,
  subjectCount: s.enrolledSubjects?.length || 0,
});
const studentQuery = () => Student.find().populate('user', 'name email phone isActive').populate('department', 'name code').sort('rollNumber');

export const listStudents = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.department) filter.department = req.query.department;
  if (req.query.semester) filter.semester = Number(req.query.semester);
  const data = await studentQuery().find(filter).lean();
  ok(res, data.map(flattenStudent));
});

export const createStudent = asyncHandler(async (req, res) => {
  const { name, email, password, phone, rollNumber, department, semester, section } = req.body;
  const dept = await Department.findOne({ _id: department, type: 'academic' });
  if (!dept) throw httpError(400, 'Select a valid academic department');
  const user = await User.create({ name, email, phone, password: password || DEFAULT_PASSWORD, role: ROLES.STUDENT });
  try {
    // enrolment: all subjects of the student's department + semester
    const subjects = await Subject.find({ department, semester: Number(semester) }).select('_id');
    const student = await Student.create({ user: user._id, rollNumber, department, semester: Number(semester), section, enrolledSubjects: subjects.map((s) => s._id) });
    ok(res, flattenStudent(await Student.findById(student._id).populate('user', 'name email phone isActive').populate('department', 'name code').lean()), 201);
  } catch (err) {
    await User.findByIdAndDelete(user._id);
    throw err;
  }
});

export const updateStudent = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) throw httpError(404, 'Student not found');
  const { name, email, phone, password, rollNumber, department, semester, section, isActive } = req.body;

  const user = await User.findById(student.user);
  if (name) user.name = name;
  if (email) user.email = email;
  if (phone !== undefined) user.phone = phone;
  if (password) user.password = password;
  if (isActive !== undefined && isActive !== '') user.isActive = parseBool(isActive);
  await user.save();

  const changedClass = (department && String(department) !== String(student.department)) || (semester && Number(semester) !== student.semester);
  if (rollNumber) student.rollNumber = rollNumber;
  if (department) student.department = department;
  if (semester) student.semester = Number(semester);
  if (section) student.section = section;
  if (changedClass) {
    const subjects = await Subject.find({ department: student.department, semester: student.semester }).select('_id');
    student.enrolledSubjects = subjects.map((s) => s._id);
  }
  await student.save();
  ok(res, flattenStudent(await Student.findById(student._id).populate('user', 'name email phone isActive').populate('department', 'name code').lean()));
});

export const deleteStudent = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) throw httpError(404, 'Student not found');
  await Attendance.updateMany({ 'records.student': student._id }, { $pull: { records: { student: student._id } } });
  await Promise.all([
    Notification.deleteMany({ user: student.user }),
    ChatHistory.deleteMany({ user: student.user }),
    User.findByIdAndDelete(student.user),
    student.deleteOne(),
  ]);
  ok(res, { _id: student._id });
});

/* ---------------- Faculty ---------------- */
const flattenFaculty = (f) => ({
  _id: f._id, userId: f.user?._id, name: f.user?.name, email: f.user?.email, phone: f.user?.phone, isActive: f.user?.isActive,
  employeeId: f.employeeId, department: f.department, designation: f.designation,
});
const loadFaculty = (id) => Faculty.findById(id).populate('user', 'name email phone isActive').populate('department', 'name code').lean();

export const listFaculty = asyncHandler(async (req, res) => {
  const data = await Faculty.find().populate('user', 'name email phone isActive').populate('department', 'name code').sort('employeeId').lean();
  ok(res, data.map(flattenFaculty));
});

export const createFaculty = asyncHandler(async (req, res) => {
  const { name, email, password, phone, employeeId, department, designation } = req.body;
  if (!(await Department.exists({ _id: department, type: 'academic' }))) throw httpError(400, 'Select a valid academic department');
  const user = await User.create({ name, email, phone, password: password || DEFAULT_PASSWORD, role: ROLES.FACULTY });
  try {
    const f = await Faculty.create({ user: user._id, employeeId, department, designation });
    ok(res, flattenFaculty(await loadFaculty(f._id)), 201);
  } catch (err) {
    await User.findByIdAndDelete(user._id);
    throw err;
  }
});

export const updateFaculty = asyncHandler(async (req, res) => {
  const f = await Faculty.findById(req.params.id);
  if (!f) throw httpError(404, 'Faculty not found');
  const { name, email, phone, password, employeeId, department, designation, isActive } = req.body;
  const user = await User.findById(f.user);
  if (name) user.name = name;
  if (email) user.email = email;
  if (phone !== undefined) user.phone = phone;
  if (password) user.password = password;
  if (isActive !== undefined && isActive !== '') user.isActive = parseBool(isActive);
  await user.save();
  if (employeeId) f.employeeId = employeeId;
  if (department) f.department = department;
  if (designation) f.designation = designation;
  await f.save();
  ok(res, flattenFaculty(await loadFaculty(f._id)));
});

export const deleteFaculty = asyncHandler(async (req, res) => {
  const f = await Faculty.findById(req.params.id);
  if (!f) throw httpError(404, 'Faculty not found');
  await Subject.updateMany({ faculty: f._id }, { $unset: { faculty: 1 } });
  await Promise.all([Notification.deleteMany({ user: f.user }), User.findByIdAndDelete(f.user), f.deleteOne()]);
  ok(res, { _id: f._id });
});

/* ---------------- Departments ---------------- */
export const listDepartments = asyncHandler(async (req, res) => ok(res, await Department.find().sort('type name').lean()));

export const createDepartment = asyncHandler(async (req, res) => {
  const { name, code, type, description } = req.body;
  ok(res, await Department.create({ name, code, type, description }), 201);
});

export const updateDepartment = asyncHandler(async (req, res) => {
  const d = await Department.findById(req.params.id);
  if (!d) throw httpError(404, 'Department not found');
  ['name', 'code', 'type', 'description'].forEach((k) => { if (req.body[k] !== undefined) d[k] = req.body[k]; });
  await d.save();
  ok(res, d);
});

export const deleteDepartment = asyncHandler(async (req, res) => {
  const id = req.params.id;
  const [s, f, sub] = await Promise.all([Student.countDocuments({ department: id }), Faculty.countDocuments({ department: id }), Subject.countDocuments({ department: id })]);
  if (s || f || sub) throw httpError(409, `Cannot delete: ${s} student(s), ${f} faculty and ${sub} subject(s) belong to this department`);
  const d = await Department.findByIdAndDelete(id);
  if (!d) throw httpError(404, 'Department not found');
  ok(res, { _id: id });
});

/* ---------------- Subjects ---------------- */
const subjectQuery = (filter = {}) =>
  Subject.find(filter).populate('department', 'name code').populate({ path: 'faculty', select: 'employeeId user', populate: { path: 'user', select: 'name' } }).sort('semester code');

const checkSubjectBody = async ({ department, faculty, semesterStartDate, semesterEndDate }) => {
  if (department && !(await Department.exists({ _id: department, type: 'academic' }))) throw httpError(400, 'Select a valid academic department');
  if (faculty && !(await Faculty.exists({ _id: faculty }))) throw httpError(400, 'Selected faculty does not exist');
  if (semesterStartDate && semesterEndDate && new Date(semesterEndDate) < new Date(semesterStartDate)) throw httpError(400, 'Semester end date must be after start date');
};

export const listSubjects = asyncHandler(async (req, res) => ok(res, await subjectQuery().lean()));

export const createSubject = asyncHandler(async (req, res) => {
  await checkSubjectBody(req.body);
  const { name, code, department, semester, credits, faculty, semesterStartDate, semesterEndDate } = req.body;
  const sub = await Subject.create({ name, code, department, semester: Number(semester), credits, faculty: faculty || null, semesterStartDate, semesterEndDate });
  // enrol every existing student of that department + semester
  await Student.updateMany({ department, semester: Number(semester) }, { $addToSet: { enrolledSubjects: sub._id } });
  ok(res, await subjectQuery({ _id: sub._id }).lean().then((r) => r[0]), 201);
});

export const updateSubject = asyncHandler(async (req, res) => {
  const sub = await Subject.findById(req.params.id);
  if (!sub) throw httpError(404, 'Subject not found');
  await checkSubjectBody(req.body);
  const before = { department: String(sub.department), semester: sub.semester };
  ['name', 'code', 'department', 'semester', 'credits', 'semesterStartDate', 'semesterEndDate'].forEach((k) => {
    if (req.body[k] !== undefined && req.body[k] !== '') sub[k] = req.body[k];
  });
  if (req.body.faculty !== undefined) sub.faculty = req.body.faculty || null;
  await sub.save();
  if (before.department !== String(sub.department) || before.semester !== sub.semester) {
    await Student.updateMany({ enrolledSubjects: sub._id }, { $pull: { enrolledSubjects: sub._id } });
    await Student.updateMany({ department: sub.department, semester: sub.semester }, { $addToSet: { enrolledSubjects: sub._id } });
  }
  if (req.body.faculty && sub.faculty) {
    const f = await Faculty.findById(sub.faculty);
    await notifyUsers([f.user], { title: 'Subject assigned', message: `${sub.name} (${sub.code}) has been assigned to you`, type: 'info', link: '/faculty/attendance' });
  }
  ok(res, await subjectQuery({ _id: sub._id }).lean().then((r) => r[0]));
});

export const deleteSubject = asyncHandler(async (req, res) => {
  const sub = await Subject.findById(req.params.id);
  if (!sub) throw httpError(404, 'Subject not found');
  if (await Attendance.exists({ subject: sub._id })) throw httpError(409, 'Cannot delete a subject that already has attendance records');
  await Promise.all([
    Student.updateMany({ enrolledSubjects: sub._id }, { $pull: { enrolledSubjects: sub._id } }),
    Timetable.deleteMany({ subject: sub._id }),
    Assignment.deleteMany({ subject: sub._id }),
    Announcement.deleteMany({ subject: sub._id }),
    sub.deleteOne(),
  ]);
  ok(res, { _id: sub._id });
});

/* ---------------- Timetable ---------------- */
const timeCheck = ({ startTime, endTime }) => {
  if (startTime && endTime && endTime <= startTime) throw httpError(400, 'End time must be after start time');
};

export const listTimetable = asyncHandler(async (req, res) =>
  ok(res, await Timetable.find().populate({ path: 'subject', select: 'name code semester', populate: { path: 'department', select: 'code' } }).sort('day startTime').lean()));

export const createTimetable = asyncHandler(async (req, res) => {
  timeCheck(req.body);
  if (!(await Subject.exists({ _id: req.body.subject }))) throw httpError(400, 'Selected subject does not exist');
  const { subject, day, startTime, endTime, room } = req.body;
  ok(res, await Timetable.create({ subject, day: Number(day), startTime, endTime, room }), 201);
});

export const updateTimetable = asyncHandler(async (req, res) => {
  const t = await Timetable.findById(req.params.id);
  if (!t) throw httpError(404, 'Timetable entry not found');
  ['subject', 'day', 'startTime', 'endTime', 'room'].forEach((k) => { if (req.body[k] !== undefined) t[k] = k === 'day' ? Number(req.body[k]) : req.body[k]; });
  timeCheck(t);
  await t.save();
  ok(res, t);
});

export const deleteTimetable = asyncHandler(async (req, res) => {
  const t = await Timetable.findByIdAndDelete(req.params.id);
  if (!t) throw httpError(404, 'Timetable entry not found');
  ok(res, { _id: req.params.id });
});

/* ---------------- Announcements ---------------- */
export const listAnnouncements = asyncHandler(async (req, res) =>
  ok(res, await Announcement.find().populate('createdBy', 'name role').populate('subject', 'name code').sort('-createdAt').limit(100).lean()));

export const createAnnouncement = asyncHandler(async (req, res) => {
  const { title, body, audience } = req.body;
  const a = await Announcement.create({ title, body, audience: audience || 'all', createdBy: req.user._id });
  const roles = a.audience === 'all' ? [ROLES.STUDENT, ROLES.FACULTY] : [a.audience === 'students' ? ROLES.STUDENT : ROLES.FACULTY];
  const users = await User.find({ role: { $in: roles }, isActive: true }).select('_id');
  await notifyUsers(users.map((u) => u._id), { title: `Announcement: ${title}`, message: body.slice(0, 120), type: 'announcement', link: '/announcements' });
  ok(res, a, 201);
});

export const deleteAnnouncement = asyncHandler(async (req, res) => {
  const a = await Announcement.findByIdAndDelete(req.params.id);
  if (!a) throw httpError(404, 'Announcement not found');
  ok(res, { _id: req.params.id });
});
