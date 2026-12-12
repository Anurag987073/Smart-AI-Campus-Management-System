import mongoose from 'mongoose';

const facultySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    employeeId: { type: String, required: [true, 'Employee ID is required'], unique: true, trim: true, uppercase: true },
    department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', required: true },
    designation: { type: String, trim: true, default: 'Assistant Professor' },
  },
  { timestamps: true }
);

export default mongoose.model('Faculty', facultySchema);
