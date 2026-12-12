import { Router } from 'express';
import { param } from 'express-validator';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import * as n from '../controllers/notificationController.js';

const r = Router();
r.use(protect);
r.get('/', n.list);
r.put('/read-all', n.markAllRead);
r.put('/:id/read', [param('id').isMongoId()], validate, n.markRead);

export default r;
