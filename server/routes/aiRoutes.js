import { Router } from 'express';
import { body } from 'express-validator';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import * as ai from '../controllers/aiController.js';

const r = Router();
r.use(protect);

r.post('/classify-complaint', authorize('student', 'admin'), [body('description').trim().isLength({ min: 5, max: 2000 }).withMessage('Describe the problem (min 5 characters)'), body('title').optional().isLength({ max: 120 })], validate, ai.classify);
r.post('/chat', authorize('student'), [body('message').trim().isLength({ min: 2, max: 500 }).withMessage('Message must be 2-500 characters')], validate, ai.chat);
r.get('/chat/history', authorize('student'), ai.chatHistory);

export default r;
