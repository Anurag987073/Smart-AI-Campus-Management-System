// Demo data: `npm run seed`  (wipes the database first - development only)
import 'dotenv/config';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Student from '../models/Student.js';
import Faculty from '../models/Faculty.js';
import Department from '../models/Department.js';
import Subject from '../models/Subject.js';
import Timetable from '../models/Timetable.js';
import Attendance from '../models/Attendance.js';
import Complaint from '../models/Complaint.js';
import ComplaintHistory from '../models/ComplaintHistory.js';
import Announcement from '../models/Announcement.js';
import Assignment from '../models/Assignment.js';
import Notification from '../models/Notification.js';
import ChatHistory from '../models/ChatHistory.js';
import Counter from '../models/Counter.js';
import { SUPPORT_DEPARTMENTS } from '../utils/constants.js';
import { todayISO, addDaysISO, toUTCDate, weekdayOfISO } from '../utils/dates.js';
import { nextComplaintId } from '../services/complaintService.js';

if (process.env.NODE_ENV === 'production' && !process.argv.includes('--force')) {
  console.error('Refusing to seed in production without --force');
  process.exit(1);
}

// deterministic pseudo-random so the demo data is the same on every run
const rng = (seed) => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

await mongoose.connect(process.env.MONGO_URI);
await Promise.all([User, Student, Faculty, Department, Subject, Timetable, Attendance, Complaint, ComplaintHistory, Announcement, Assignment, Notification, ChatHistory, Counter].map((m) => m.deleteMany({})));

const today = todayISO();
const semStart = addDaysISO(today, -70);
const semEnd = addDaysISO(today, 60);

// departments
const mca = await Department.create({ name: 'Computer Applications', code: 'MCA', type: 'academic', description: 'Master of Computer Applications' });
const it = await Department.create({ name: 'Information Technology', code: 'IT', type: 'academic', description: 'B.Tech Information Technology' });
const support = {};
for (const d of SUPPORT_DEPARTMENTS) support[d.name] = await Department.create({ ...d, type: 'support' });

// users
await User.create({ name: 'Campus Admin', email: 'admin@campus.edu', password: 'Admin@123', role: 'admin' });
const mk = async (name, email, pw, role) => User.create({ name, email, password: pw, role });

const facultyData = [
  ['Dr. Meera Nair', 'meera@campus.edu', 'FAC001', mca, 'Professor'],
  ['Prof. Rahul Verma', 'rahul@campus.edu', 'FAC002', mca, 'Associate Professor'],
  ['Dr. Anjali Rao', 'anjali@campus.edu', 'FAC003', mca, 'Assistant Professor'],
  ['Prof. Karan Mehta', 'karan@campus.edu', 'FAC004', it, 'Assistant Professor'],
];
const faculty = [];
for (const [name, email, employeeId, department, designation] of facultyData) {
  const u = await mk(name, email, 'Faculty@123', 'faculty');
  faculty.push(await Faculty.create({ user: u._id, employeeId, department: department._id, designation }));
}

// subjects
const subjectData = [
  ['Java Programming', 'JAVA301', mca, 3, 0], ['Database Management Systems', 'DBM302', mca, 3, 1],
  ['Web Technologies', 'WEB303', mca, 3, 0], ['Data Structures', 'DSA304', mca, 3, 1], ['Software Engineering', 'SEN305', mca, 3, 2],
  ['Operating Systems', 'OSY501', it, 5, 3], ['Computer Networks', 'CNW502', it, 5, 3], ['Cloud Computing', 'CLD503', it, 5, 3],
];
const subjects = {};
for (const [name, code, dept, semester, fi] of subjectData) {
  subjects[code] = await Subject.create({ name, code, department: dept._id, semester, credits: 4, faculty: faculty[fi]._id, semesterStartDate: toUTCDate(semStart), semesterEndDate: toUTCDate(semEnd) });
}

// weekly timetable  [code, day(0=Sun), start, end, room]
const slots = [
  ['JAVA301', 1, '09:00', '10:00', 'A-101'], ['JAVA301', 3, '09:00', '10:00', 'A-101'], ['JAVA301', 5, '10:00', '11:00', 'A-101'],
  ['DBM302', 1, '10:00', '11:00', 'A-102'], ['DBM302', 2, '09:00', '10:00', 'A-102'], ['DBM302', 4, '11:00', '12:00', 'A-102'],
  ['WEB303', 2, '10:00', '11:00', 'Lab-2'], ['WEB303', 3, '11:00', '12:00', 'Lab-2'], ['WEB303', 5, '09:00', '10:00', 'Lab-2'],
  ['DSA304', 1, '11:00', '12:00', 'A-103'], ['DSA304', 4, '09:00', '10:00', 'A-103'], ['DSA304', 5, '11:00', '12:00', 'A-103'],
  ['SEN305', 2, '11:00', '12:00', 'A-101'], ['SEN305', 3, '10:00', '11:00', 'A-101'], ['SEN305', 4, '10:00', '11:00', 'A-101'],
  ['OSY501', 1, '12:00', '13:00', 'B-201'], ['OSY501', 3, '12:00', '13:00', 'B-201'],
  ['CNW502', 2, '12:00', '13:00', 'B-202'], ['CNW502', 4, '12:00', '13:00', 'B-202'],
  ['CLD503', 5, '12:00', '13:00', 'B-203'], ['CLD503', 1, '14:00', '15:00', 'B-203'],
];
await Timetable.insertMany(slots.map(([c, day, startTime, endTime, room]) => ({ subject: subjects[c]._id, day, startTime, endTime, room })));

// students: [name, email, roll, dept, semester, attendance tendency]
const studentData = [
  ['Aarav Sharma', 'aarav@student.edu', 'MCA2401', mca, 3, 0.95], ['Diya Patel', 'diya@student.edu', 'MCA2402', mca, 3, 0.86],
  ['Rohan Gupta', 'rohan@student.edu', 'MCA2403', mca, 3, 0.79], ['Sneha Iyer', 'sneha@student.edu', 'MCA2404', mca, 3, 0.70],
  ['Vikram Singh', 'vikram@student.edu', 'MCA2405', mca, 3, 0.58], ['Priya Menon', 'priya@student.edu', 'MCA2406', mca, 3, 0.90],
  ['Arjun Reddy', 'arjun@student.edu', 'IT2501', it, 5, 0.82], ['Kavya Joshi', 'kavya@student.edu', 'IT2502', it, 5, 0.72],
];
const students = [];
for (const [name, email, rollNumber, dept, semester, bias] of studentData) {
  const u = await mk(name, email, 'Student@123', 'student');
  const subs = await Subject.find({ department: dept._id, semester }).select('_id');
  students.push({ doc: await Student.create({ user: u._id, rollNumber, department: dept._id, semester, enrolledSubjects: subs.map((s) => s._id) }), user: u, bias });
}

// attendance history: every timetable slot from semester start up to YESTERDAY (today is left for faculty to mark)
const rand = rng(42);
const attendanceDocs = [];
for (let d = semStart; d < today; d = addDaysISO(d, 1)) {
  const dow = weekdayOfISO(d);
  for (const [code, day, startTime] of slots) {
    if (day !== dow || rand() < 0.06) continue; // 6% of lectures were cancelled
    const subject = subjects[code];
    const enrolled = students.filter((s) => s.doc.enrolledSubjects.some((e) => String(e) === String(subject._id)));
    attendanceDocs.push({
      subject: subject._id, faculty: subject.faculty, date: toUTCDate(d), slot: startTime,
      records: enrolled.map((s) => ({ student: s.doc._id, status: rand() < Math.min(0.99, s.bias + (rand() - 0.5) * 0.12) ? 'present' : 'absent' })),
    });
  }
}
await Attendance.insertMany(attendanceDocs);

// complaints
const admin = await User.findOne({ role: 'admin' });
const complaintData = [
  [0, 'Projector not working in A-101', 'The projector in our classroom A-101 is not working since Monday. Lectures are affected.', 'Classroom Issues', 'Classroom Block A', 'Medium', 'IT Support', 'Assigned', 0],
  [1, 'Wi-Fi very slow in library', 'Wifi is extremely slow in the library reading room, cannot download study material.', 'Internet and Wi-Fi Issues', 'Library', 'Medium', 'IT Support', 'In Progress', 0],
  [2, 'Water leakage in washroom', 'There is a water leak in the ground floor washroom and the floor is slippery and unsafe.', 'Washroom Issues', 'Main Building', 'High', 'Maintenance', 'Resolved', 2],
  [3, 'Fan not working in Lab 2', 'Three ceiling fans in Computer Lab 2 are not working. It gets very hot during afternoon labs.', 'Electricity Issues', 'Computer Lab', 'Medium', null, 'Submitted', null],
  [0, 'Bus route 5 arrives late', 'The route 5 bus has been arriving 30 minutes late for the last week.', 'Transportation Issues', 'Bus Stop', 'Low', 'Transport', 'Pending', null],
  [4, 'Mess food quality', 'The hostel mess food quality has dropped and the dining area is not clean.', 'Hostel Issues', 'Boys Hostel', 'Medium', 'Hostel Administration', 'Rejected', null],
];
for (const [si, title, description, category, location, priority, deptName, status, fi] of complaintData) {
  const student = students[si];
  const assignedTo = fi !== null ? faculty[fi].user : null;
  const c = await Complaint.create({
    complaintId: await nextComplaintId(), student: student.doc._id, title, description, category, location, priority, status,
    department: deptName && ['Assigned', 'In Progress', 'Resolved'].includes(status) ? support[deptName]._id : null, assignedTo,
    ai: { category, priority, department: deptName || 'Maintenance', summary: title, suggestedAction: `Assign the issue to the ${deptName || 'Maintenance'} department.`, source: 'fallback', reviewed: status !== 'Submitted' },
    ...(status === 'Resolved' ? { resolution: { comment: 'Pipe repaired and floor cleaned.', resolvedAt: new Date(), resolvedBy: faculty[2].user } } : {}),
  });
  await ComplaintHistory.create({ complaint: c._id, status: 'Submitted', changedBy: student.user._id, comment: 'Complaint submitted' });
  if (status !== 'Submitted') await ComplaintHistory.create({ complaint: c._id, status: status === 'Resolved' || status === 'In Progress' ? 'Assigned' : status, changedBy: admin._id, comment: status === 'Rejected' ? 'Not a campus-managed service; forwarded to the mess committee.' : 'Reviewed and routed.' });
  if (status === 'In Progress') await ComplaintHistory.create({ complaint: c._id, status, changedBy: faculty[fi].user, comment: 'Network team has been informed, checking access points.' });
  if (status === 'Resolved') {
    await ComplaintHistory.create({ complaint: c._id, status: 'In Progress', changedBy: faculty[fi].user, comment: 'Plumber visited.' });
    await ComplaintHistory.create({ complaint: c._id, status, changedBy: faculty[fi].user, comment: 'Pipe repaired and floor cleaned.' });
  }
}

// announcements & assignments
await Announcement.create({ title: 'Mid-semester examinations', body: 'Mid-semester examinations begin in three weeks. The detailed schedule will be shared by the examination cell.', createdBy: admin._id, audience: 'all' });
await Announcement.create({ title: 'Library timing extended', body: 'The central library will stay open until 8 PM on weekdays during the examination period.', createdBy: admin._id, audience: 'students' });
await Announcement.create({ title: 'Java lab test', body: 'Lab test on collections and exception handling next Friday. Bring your lab records.', createdBy: faculty[0].user, audience: 'students', subject: subjects.JAVA301._id });
await Announcement.create({ title: 'Faculty meeting', body: 'Department meeting on Thursday at 3 PM in the conference room.', createdBy: admin._id, audience: 'faculty' });
await Assignment.create({ title: 'Assignment 2: Collections Framework', description: 'Implement a student record manager using ArrayList and HashMap.', subject: subjects.JAVA301._id, createdBy: faculty[0]._id, dueDate: toUTCDate(addDaysISO(today, 7)) });
await Assignment.create({ title: 'ER Diagram for Library System', description: 'Design a normalised schema up to 3NF.', subject: subjects.DBM302._id, createdBy: faculty[1]._id, dueDate: toUTCDate(addDaysISO(today, 10)) });

console.log('\nSeed complete. Demo logins:');
console.log('  Admin    admin@campus.edu    / Admin@123');
console.log('  Faculty  meera@campus.edu    / Faculty@123   (also rahul@, anjali@, karan@)');
console.log('  Student  aarav@student.edu   / Student@123   (safe)  | sneha@ (warning) | vikram@ (critical)');
await mongoose.disconnect();
