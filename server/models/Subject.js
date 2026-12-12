import mongoose from 'mongoose';

const subjectSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Subject name is required'], trim: true },
    code: { type: String, required: [true, 'Subject code is required'], unique: true, uppercase: true, trim: true },
    department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', required: true },
    semester: { type: Number, required: true, min: 1, max: 10 },
    credits: { type: Number, default: 3, min: 0, max: 10 },
    faculty: { type: mongoose.Schema.Types.ObjectId, ref: 'Faculty', default: null },
    // used by Attendance Planning to count remaining scheduled lectures
    semesterStartDate: { type: Date },
    semesterEndDate: { type: Date },
  },
  { timestamps: true }
);

subjectSchema.index({ faculty: 1 });
subjectSchema.index({ department: 1, semester: 1 });

export default mongoose.model('Subject', subjectSchema);
