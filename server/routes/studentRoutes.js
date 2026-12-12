import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { imageUpload } from '../middleware/upload.js';
import * as s from '../controllers/studentController.js';
import { CATEGORIES, PRIORITIES, LOCATIONS, STATUSES } from '../utils/constants.js';

const r = Router();
r.use(protect, authorize('student'));
const id = param('id').isMongoId().withMessage('Invalid id');

r.get('/dashboard', s.dashboard);
r.get('/profile', s.profile);
r.get('/attendance', [query('subject').optional().isMongoId()], validate, s.attendance);
r.get('/attendance/analysis', s.attendanceAnalysis);
r.get('/timetable', s.timetable);
r.get('/announcements', s.announcements);
r.get('/assignments', s.assignments);

r.post('/complaints', imageUpload.single('image'), [
  body('title').trim().isLength({ min: 5, max: 120 }).withMessage('Title must be 5-120 characters'),
  body('description').trim().isLength({ min: 10, max: 2000 }).withMessage('Description must be 10-2000 characters'),
  body('category').optional({ values: 'falsy' }).isIn(CATEGORIES).withMessage('Invalid category'),
  body('location').isIn(LOCATIONS).withMessage('Select a campus location'),
  body('priority').optional({ values: 'falsy' }).isIn(PRIORITIES).withMessage('Invalid priority'),
], validate, s.createComplaint);
r.get('/complaints', [query('status').optional().isIn(STATUSES)], validate, s.listComplaints);
r.get('/complaints/:id', [id], validate, s.getComplaint);
r.put('/complaints/:id/reopen', [id, body('reason').trim().isLength({ min: 5, max: 500 }).withMessage('Tell us why it is not resolved (min 5 characters)')], validate, s.reopenComplaint);
r.post('/complaints/:id/feedback', [id, body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be 1-5'), body('comment').optional().isLength({ max: 500 })], validate, s.complaintFeedback);

export default r;
