import Notification from '../models/Notification.js';
import User from '../models/User.js';

export const notifyUsers = async (userIds, { title, message, type = 'info', link = '' }) => {
  const ids = [...new Set(userIds.filter(Boolean).map(String))];
  if (!ids.length) return;
  await Notification.insertMany(ids.map((user) => ({ user, title, message, type, link })));
};

export const notifyRole = async (role, payload) => {
  const users = await User.find({ role, isActive: true }).select('_id');
  await notifyUsers(users.map((u) => u._id), payload);
};
