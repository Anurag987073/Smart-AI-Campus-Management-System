import Complaint from '../models/Complaint.js';
import ComplaintHistory from '../models/ComplaintHistory.js';
import Counter from '../models/Counter.js';
import { notifyUsers } from '../utils/notify.js';

export const nextComplaintId = async () => {
  const seq = await Counter.next('complaint');
  return `CMP-${new Date().getFullYear()}-${String(seq).padStart(5, '0')}`;
};

export const logHistory = (complaintId, status, userId, comment = '') =>
  ComplaintHistory.create({ complaint: complaintId, status, changedBy: userId, comment });

export const complaintWithHistory = async (query) => {
  const complaint = await Complaint.findOne(query)
    .populate({ path: 'student', populate: { path: 'user', select: 'name email' }, select: 'rollNumber user semester' })
    .populate('department', 'name code')
    .populate('assignedTo', 'name email')
    .lean();
  if (!complaint) return null;
  const history = await ComplaintHistory.find({ complaint: complaint._id }).populate('changedBy', 'name role').sort('createdAt').lean();
  return { ...complaint, history };
};

// Status change used by admin, faculty and student flows. Keeps history + notifications consistent.
export async function changeStatus(complaint, status, user, comment, { notifyStudentUserId } = {}) {
  const changed = complaint.status !== status;
  complaint.status = status;
  if (status === 'Resolved') {
    complaint.resolution = { comment, resolvedAt: new Date(), resolvedBy: user._id };
  }
  await complaint.save();
  if (changed || comment) await logHistory(complaint._id, status, user._id, comment);
  if (notifyStudentUserId && changed) {
    await notifyUsers([notifyStudentUserId], {
      title: `Complaint ${complaint.complaintId} is now ${status}`,
      message: comment || complaint.title,
      type: 'complaint',
      link: '/student/complaints',
    });
  }
}
