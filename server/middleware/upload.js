import multer from 'multer';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { httpError } from '../utils/httpError.js';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'uploads');

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, dir),
  filename: (req, file, cb) => cb(null, `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`),
});

const build = (mimes, maxMB) =>
  multer({
    storage,
    limits: { fileSize: maxMB * 1024 * 1024, files: 1 },
    fileFilter: (req, file, cb) =>
      mimes.includes(file.mimetype) ? cb(null, true) : cb(httpError(400, 'File type not allowed')),
  });

const IMAGES = ['image/jpeg', 'image/png', 'image/webp'];
const DOCS = [
  ...IMAGES, 'application/pdf', 'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
];

export const imageUpload = build(IMAGES, 3);
export const documentUpload = build(DOCS, 10);
