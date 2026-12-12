import User from '../models/User.js';
import Student from '../models/Student.js';
import Faculty from '../models/Faculty.js';
import Subject from '../models/Subject.js';
import Department from '../models/Department.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { httpError } from '../utils/httpError.js';
import { generateToken } from '../utils/generateToken.js';
import { ROLES } from '../utils/constants.js';

const withProfile = async (user) => {
  let profile = null;
  if (user.role === ROLES.STUDENT) profile = await Student.findOne({ user: user._id }).populate('department', 'name code').lean();
  if (user.role === ROLES.FACULTY) profile = await Faculty.findOne({ user: user._id }).populate('department', 'name code').lean();
  return { id: user._id, name: user.name, email: user.email, role: user.role, phone: user.phone, avatar: user.avatar, profile };
};

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  // same message for unknown email / wrong password so accounts cannot be enumerated
  if (!user || !(await user.matchPassword(password))) throw httpError(401, 'Invalid email or password');
  if (!user.isActive) throw httpError(403, 'This account has been deactivated');
  res.json({ success: true, token: generateToken(user), user: await withProfile(user) });
});

// Public self-registration always creates a STUDENT. Faculty/admin accounts are created by an admin.
export const register = asyncHandler(async (req, res) => {
  const { name, email, password, rollNumber, department, semester } = req.body;
  const dept = await Department.findOne({ _id: department, type: 'academic' });
  if (!dept) throw httpError(400, 'Select a valid department');

  const user = await User.create({ name, email, password, role: ROLES.STUDENT });
  try {
    const subjects = await Subject.find({ department, semester: Number(semester) }).select('_id');
    await Student.create({ user: user._id, rollNumber, department, semester: Number(semester), enrolledSubjects: subjects.map((s) => s._id) });
  } catch (err) {
    await User.findByIdAndDelete(user._id); // do not leave an orphan user behind
    throw err;
  }
  res.status(201).json({ success: true, token: generateToken(user), user: await withProfile(user) });
});

export const me = asyncHandler(async (req, res) => {
  res.json({ success: true, user: await withProfile(req.user) });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone } = req.body;
  if (name) req.user.name = name;
  if (phone !== undefined) req.user.phone = phone;
  await req.user.save();
  res.json({ success: true, user: await withProfile(req.user) });
});

export const changePassword = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.matchPassword(req.body.currentPassword))) throw httpError(400, 'Current password is incorrect');
  user.password = req.body.newPassword;
  await user.save();
  res.json({ success: true, message: 'Password updated' });
});

export const publicDepartments = asyncHandler(async (req, res) => {
  const data = await Department.find({ type: 'academic' }).select('name code').sort('name').lean();
  res.json({ success: true, data });
});
