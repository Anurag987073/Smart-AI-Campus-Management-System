import Student from '../models/Student.js';
import Faculty from '../models/Faculty.js';
import { httpError } from './httpError.js';

export const getStudentProfile = async (req) => {
  const s = await Student.findOne({ user: req.user._id });
  if (!s) throw httpError(404, 'Student profile not found');
  return s;
};

export const getFacultyProfile = async (req) => {
  const f = await Faculty.findOne({ user: req.user._id });
  if (!f) throw httpError(404, 'Faculty profile not found');
  return f;
};
