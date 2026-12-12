import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

const announcementSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Title is required'], trim: true, maxlength: 150 },
    body: { type: String, required: [true, 'Message is required'], trim: true, maxlength: 3000 },
    createdBy: { type: ObjectId, ref: 'User', required: true },
    audience: { type: String, enum: ['all', 'students', 'faculty'], default: 'all' },
    subject: { type: ObjectId, ref: 'Subject', default: null }, // set when faculty targets a class
  },
  { timestamps: true }
);

announcementSchema.index({ createdAt: -1 });

export default mongoose.model('Announcement', announcementSchema);
