import { Router } from 'express';
import { body } from 'express-validator';
import rateLimitLogin from '../middleware/rateLimit.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import * as c from '../controllers/authController.js';

const r = Router();

r.post('/login', rateLimitLogin, [body('email').isEmail().withMessage('Enter a valid email'), body('password').notEmpty().withMessage('Password is required')], validate, c.login);
r.post('/register', rateLimitLogin, [
  body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Name must be 2-100 characters'),
  body('email').isEmail().withMessage('Enter a valid email').normalizeEmail(),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('rollNumber').trim().notEmpty().withMessage('Roll number is required'),
  body('department').isMongoId().withMessage('Select a department'),
  body('semester').isInt({ min: 1, max: 10 }).withMessage('Semester must be 1-10'),
], validate, c.register);
r.get('/departments', c.publicDepartments);
r.get('/me', protect, c.me);
r.put('/profile', protect, [body('name').optional().trim().isLength({ min: 2, max: 100 }), body('phone').optional({ values: 'falsy' }).trim().isLength({ max: 20 })], validate, c.updateProfile);
r.put('/password', protect, [body('currentPassword').notEmpty().withMessage('Current password is required'), body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters')], validate, c.changePassword);

export default r;
