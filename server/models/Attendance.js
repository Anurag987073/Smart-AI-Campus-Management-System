import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

const recordSchema = new mongoose.Schema(
  { student: { type: ObjectId, ref: 'Student', required: true }, status: { type: String, enum: ['present', 'absent'], required: true } },
  { _id: false }
);

const changeSchema = new mongoose.Schema(
  { student: { type: ObjectId, ref: 'Student' }, from: String, to: String },
  { _id: false }
);

// Audit trail: every edit after the first save is recorded with who/when/why
const historySchema = new mongoose.Schema(
  {
    editedBy: { type: ObjectId, ref: 'User' },
    editedAt: { type: Date, default: Date.now },
    reason: { type: String, required: true },
    changes: [changeSchema],
  },
  { _id: false }
);

// One document = one conducted lecture of one subject
const attendanceSchema = new mongoose.Schema(
  {
    subject: { type: ObjectId, ref: 'Subject', required: true },
    faculty: { type: ObjectId, ref: 'Faculty', required: true },
    date: { type: Date, required: true },
    slot: { type: String, default: 'extra' }, // timetable startTime or 'extra'
    records: { type: [recordSchema], validate: [(v) => v.length > 0, 'At least one student record is required'] },
    history: [historySchema],
  },
  { timestamps: true }
);

attendanceSchema.index({ subject: 1, date: 1, slot: 1 }, { unique: true });
attendanceSchema.index({ 'records.student': 1, subject: 1 });

export default mongoose.model('Attendance', attendanceSchema);
