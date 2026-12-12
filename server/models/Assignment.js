import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

const assignmentSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Title is required'], trim: true, maxlength: 150 },
    description: { type: String, trim: true, maxlength: 2000, default: '' },
    subject: { type: ObjectId, ref: 'Subject', required: true },
    createdBy: { type: ObjectId, ref: 'Faculty', required: true },
    dueDate: { type: Date, required: [true, 'Due date is required'] },
    file: { type: String, default: '' },
    fileName: { type: String, default: '' },
  },
  { timestamps: true }
);

assignmentSchema.index({ subject: 1, dueDate: 1 });

export default mongoose.model('Assignment', assignmentSchema);
