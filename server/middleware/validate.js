import fs from 'fs';
import { validationResult } from 'express-validator';

export const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (errors.isEmpty()) return next();
  const files = req.file ? [req.file] : [];
  files.forEach((f) => fs.unlink(f.path, () => {}));
  const list = errors.array();
  res.status(400).json({
    success: false,
    message: list[0].msg,
    errors: list.map((e) => ({ field: e.path, message: e.msg })),
  });
};
