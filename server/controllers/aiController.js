import { asyncHandler } from '../utils/asyncHandler.js';
import { classifyComplaint, aiEnabled } from '../services/aiClassifier.js';
import { answerStudentQuestion } from '../services/chatService.js';
import { getStudentProfile } from '../utils/profiles.js';
import ChatHistory from '../models/ChatHistory.js';

export const classify = asyncHandler(async (req, res) => {
  const result = await classifyComplaint({ title: req.body.title || '', description: req.body.description });
  res.json({ success: true, data: result });
});

export const chat = asyncHandler(async (req, res) => {
  const student = await getStudentProfile(req);
  const out = await answerStudentQuestion(student, req.user, req.body.message.trim());
  res.json({ success: true, data: out });
});

export const chatHistory = asyncHandler(async (req, res) => {
  const h = await ChatHistory.findOne({ user: req.user._id }).lean();
  res.json({ success: true, data: (h?.messages || []).slice(-30), aiEnabled: aiEnabled() });
});
