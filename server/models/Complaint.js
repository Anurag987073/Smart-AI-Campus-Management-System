import mongoose from 'mongoose';
import { CATEGORIES, STATUSES, PRIORITIES, LOCATIONS } from '../utils/constants.js';

const { ObjectId } = mongoose.Schema.Types;

const complaintSchema = new mongoose.Schema(
  {
    complaintId: { type: String, required: true, unique: true },
    student: { type: ObjectId, ref: 'Student', required: true },
    title: { type: String, required: [true, 'Title is required'], trim: true, maxlength: 120 },
    description: { type: String, required: [true, 'Description is required'], trim: true, maxlength: 2000 },
    category: { type: String, enum: CATEGORIES, required: true },
    location: { type: String, enum: LOCATIONS, required: true },
    image: { type: String, default: '' },
    priority: { type: String, enum: PRIORITIES, default: 'Medium' },
    status: { type: String, enum: STATUSES, default: 'Submitted' },
    department: { type: ObjectId, ref: 'Department', default: null }, // assigned support department
    assignedTo: { type: ObjectId, ref: 'User', default: null }, // responsible faculty / staff
    // AI suggestion - must be reviewed by admin before final assignment
    ai: {
      category: String,
      priority: String,
      department: String,
      summary: String,
      suggestedAction: String,
      source: { type: String, enum: ['openai', 'fallback'] },
      reviewed: { type: Boolean, default: false },
    },
    resolution: {
      comment: String,
      resolvedAt: Date,
      resolvedBy: { type: ObjectId, ref: 'User' },
    },
    feedback: { rating: { type: Number, min: 1, max: 5 }, comment: { type: String, maxlength: 500 }, at: Date },
  },
  { timestamps: true }
);

complaintSchema.index({ student: 1, createdAt: -1 });
complaintSchema.index({ assignedTo: 1, status: 1 });
complaintSchema.index({ status: 1, category: 1 });

export default mongoose.model('Complaint', complaintSchema);
