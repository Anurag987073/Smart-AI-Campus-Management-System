import mongoose from 'mongoose';

const departmentSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Department name is required'], unique: true, trim: true },
    code: { type: String, required: [true, 'Department code is required'], unique: true, uppercase: true, trim: true, maxlength: 10 },
    // academic = has students/subjects; support = receives complaints (IT Support, Maintenance...)
    type: { type: String, enum: ['academic', 'support'], default: 'academic' },
    description: { type: String, trim: true, maxlength: 300 },
  },
  { timestamps: true }
);

export default mongoose.model('Department', departmentSchema);
