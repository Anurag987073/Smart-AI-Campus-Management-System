import mongoose from 'mongoose';

const hhmm = /^([01]\d|2[0-3]):[0-5]\d$/;

const timetableSchema = new mongoose.Schema(
  {
    subject: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
    day: { type: Number, required: true, min: 0, max: 6 }, // 0 = Sunday
    startTime: { type: String, required: true, match: [hhmm, 'Start time must be HH:mm'] },
    endTime: { type: String, required: true, match: [hhmm, 'End time must be HH:mm'] },
    room: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

timetableSchema.index({ subject: 1, day: 1, startTime: 1 }, { unique: true });

export default mongoose.model('Timetable', timetableSchema);
