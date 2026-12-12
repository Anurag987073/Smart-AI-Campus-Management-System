import mongoose from 'mongoose';
import { STATUSES } from '../utils/constants.js';

const { ObjectId } = mongoose.Schema.Types;

const complaintHistorySchema = new mongoose.Schema(
  {
    complaint: { type: ObjectId, ref: 'Complaint', required: true },
    status: { type: String, enum: STATUSES, required: true },
    changedBy: { type: ObjectId, ref: 'User', required: true },
    comment: { type: String, trim: true, maxlength: 1000, default: '' },
  },
  { timestamps: true }
);

complaintHistorySchema.index({ complaint: 1, createdAt: 1 });

export default mongoose.model('ComplaintHistory', complaintHistorySchema);
