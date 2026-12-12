import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { documentUpload } from '../middleware/upload.js';
import * as f from '../controllers/facultyController.js';

const r = Router();
r.use(protect, authorize('faculty'));
const id = param('id').isMongoId().withMessage('Invalid id');

r.get('/dashboard', f.dashboard);
r.get('/students', f.students);
r.get('/subjects', f.subjects);
r.get('/timetable', f.timetable);

r.get('/attendance', [query('subject').isMongoId().withMessage('Select a subject')], validate, f.getAttendance);
r.post('/attendance', [
  body('subject').isMongoId().withMessage('Select a subject'),
  body('date').matches(/^\d{4}-\d{2}-\d{2}$/).withMessage('Date must be YYYY-MM-DD'),
  body('slot').optional().matches(/^(extra|\d{2}:\d{2})$/).withMessage('Invalid slot'),
  body('records').isArray({ min: 1 }).withMessage('Attendance list is required'),
  body('records.*.student').isMongoId().withMessage('Invalid student'),
  body('records.*.status').isIn(['present', 'absent']).withMessage('Status must be present or absent'),
  body('reason').optional().isLength({ max: 300 }),
], validate, f.saveAttendance);
r.get('/attendance/report', f.attendanceReport);

r.get('/complaints', f.complaints);
r.get('/complaints/:id', [id], validate, f.getComplaint);
r.put('/complaints/:id', [id, body('status').isIn(['In Progress', 'Resolved']).withMessage('Status must be In Progress or Resolved'), body('comment').trim().notEmpty().withMessage('Add a comment').isLength({ max: 1000 })], validate, f.updateComplaint);

r.get('/announcements', f.listAnnouncements);
r.post('/announcements', [body('subject').isMongoId().withMessage('Select a class'), body('title').trim().notEmpty().withMessage('Title is required'), body('body').trim().notEmpty().withMessage('Message is required')], validate, f.createAnnouncement);
r.delete('/announcements/:id', [id], validate, f.deleteAnnouncement);

r.get('/assignments', f.listAssignments);
r.post('/assignments', documentUpload.single('file'), [body('subject').isMongoId().withMessage('Select a subject'), body('title').trim().notEmpty().withMessage('Title is required'), body('dueDate').isISO8601().withMessage('Due date is required')], validate, f.createAssignment);
r.delete('/assignments/:id', [id], validate, f.deleteAssignment);

export default r;
