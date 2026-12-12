import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import * as a from '../controllers/adminController.js';
import * as ac from '../controllers/adminComplaintController.js';
import { CATEGORIES, STATUSES, PRIORITIES } from '../utils/constants.js';

const r = Router();
r.use(protect, authorize('admin'));

const id = param('id').isMongoId().withMessage('Invalid id');
const person = [
  body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Name must be 2-100 characters'),
  body('email').isEmail().withMessage('Enter a valid email').normalizeEmail(),
  body('password').optional({ values: 'falsy' }).isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('phone').optional({ values: 'falsy' }).trim().isLength({ max: 20 }),
  body('department').isMongoId().withMessage('Select a department'),
];
const personUpdate = [
  body('name').optional().trim().isLength({ min: 2, max: 100 }),
  body('email').optional().isEmail().normalizeEmail(),
  body('password').optional({ values: 'falsy' }).isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('department').optional().isMongoId(),
];

r.get('/dashboard', ac.dashboard);

// students
r.get('/students', a.listStudents);
r.post('/students', [...person, body('rollNumber').trim().notEmpty().withMessage('Roll number is required'), body('semester').isInt({ min: 1, max: 10 }).withMessage('Semester must be 1-10')], validate, a.createStudent);
r.put('/students/:id', [id, ...personUpdate, body('semester').optional().isInt({ min: 1, max: 10 })], validate, a.updateStudent);
r.delete('/students/:id', [id], validate, a.deleteStudent);

// faculty
r.get('/faculty', a.listFaculty);
r.post('/faculty', [...person, body('employeeId').trim().notEmpty().withMessage('Employee ID is required')], validate, a.createFaculty);
r.put('/faculty/:id', [id, ...personUpdate], validate, a.updateFaculty);
r.delete('/faculty/:id', [id], validate, a.deleteFaculty);

// departments
r.get('/departments', a.listDepartments);
r.post('/departments', [body('name').trim().notEmpty().withMessage('Name is required'), body('code').trim().notEmpty().withMessage('Code is required'), body('type').optional().isIn(['academic', 'support'])], validate, a.createDepartment);
r.put('/departments/:id', [id, body('type').optional().isIn(['academic', 'support'])], validate, a.updateDepartment);
r.delete('/departments/:id', [id], validate, a.deleteDepartment);

// subjects
const subjectBody = [
  body('name').trim().notEmpty().withMessage('Subject name is required'),
  body('code').trim().notEmpty().withMessage('Subject code is required'),
  body('department').isMongoId().withMessage('Select a department'),
  body('semester').isInt({ min: 1, max: 10 }).withMessage('Semester must be 1-10'),
  body('faculty').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid faculty'),
  body('semesterStartDate').optional({ values: 'falsy' }).isISO8601().withMessage('Invalid start date'),
  body('semesterEndDate').optional({ values: 'falsy' }).isISO8601().withMessage('Invalid end date'),
];
r.get('/subjects', a.listSubjects);
r.post('/subjects', subjectBody, validate, a.createSubject);
r.put('/subjects/:id', [id, ...subjectBody], validate, a.updateSubject);
r.delete('/subjects/:id', [id], validate, a.deleteSubject);

// timetable
const ttBody = [
  body('subject').isMongoId().withMessage('Select a subject'),
  body('day').isInt({ min: 0, max: 6 }).withMessage('Select a day'),
  body('startTime').matches(/^([01]\d|2[0-3]):[0-5]\d$/).withMessage('Start time must be HH:mm'),
  body('endTime').matches(/^([01]\d|2[0-3]):[0-5]\d$/).withMessage('End time must be HH:mm'),
];
r.get('/timetable', a.listTimetable);
r.post('/timetable', ttBody, validate, a.createTimetable);
r.put('/timetable/:id', [id, ...ttBody], validate, a.updateTimetable);
r.delete('/timetable/:id', [id], validate, a.deleteTimetable);

// announcements
r.get('/announcements', a.listAnnouncements);
r.post('/announcements', [body('title').trim().notEmpty().withMessage('Title is required'), body('body').trim().notEmpty().withMessage('Message is required'), body('audience').optional().isIn(['all', 'students', 'faculty'])], validate, a.createAnnouncement);
r.delete('/announcements/:id', [id], validate, a.deleteAnnouncement);

// complaints
r.get('/complaints', [query('status').optional().isIn(STATUSES), query('category').optional().isIn(CATEGORIES), query('priority').optional().isIn(PRIORITIES)], validate, ac.listComplaints);
r.get('/complaints/insights', ac.complaintInsights);
r.get('/complaints/:id', [id], validate, ac.getComplaint);
r.put('/complaints/:id', [
  id,
  body('status').optional().isIn(STATUSES).withMessage('Invalid status'),
  body('priority').optional().isIn(PRIORITIES).withMessage('Invalid priority'),
  body('category').optional().isIn(CATEGORIES).withMessage('Invalid category'),
  body('department').optional({ values: 'falsy' }).isMongoId(),
  body('assignedTo').optional({ values: 'falsy' }).isMongoId(),
  body('comment').optional().isLength({ max: 1000 }),
], validate, ac.updateComplaint);

// reports
r.get('/reports/attendance', ac.attendanceReport);
r.get('/reports/complaints', ac.complaintReport);

export default r;
