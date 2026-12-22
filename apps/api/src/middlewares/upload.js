import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { env } from '../config/env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadRoot = path.resolve(__dirname, '../../', env.uploadDir);

if (!fs.existsSync(uploadRoot)) {
  fs.mkdirSync(uploadRoot, { recursive: true });
}

const ALLOWED_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'application/pdf',
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'video/ogg',
]);

const ALLOWED_EXTS = new Set([
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.gif',
  '.pdf',
  '.mp4',
  '.webm',
  '.mov',
  '.ogg',
]);

function matchesMagicBytes(buf, mime) {
  if (!buf || buf.length < 4) return false;

  switch (mime) {
    case 'image/jpeg':
      return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    case 'image/png':
      return (
        buf.length >= 8 &&
        buf[0] === 0x89 &&
        buf[1] === 0x50 &&
        buf[2] === 0x4e &&
        buf[3] === 0x47 &&
        buf[4] === 0x0d &&
        buf[5] === 0x0a &&
        buf[6] === 0x1a &&
        buf[7] === 0x0a
      );
    case 'image/gif':
      return buf.subarray(0, 4).toString('ascii') === 'GIF8';
    case 'image/webp':
      return (
        buf.length >= 12 &&
        buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buf.subarray(8, 12).toString('ascii') === 'WEBP'
      );
    case 'application/pdf':
      return buf.subarray(0, 4).toString('ascii') === '%PDF';
    case 'video/mp4':
    case 'video/quicktime': {
      if (buf.length < 8) return false;
      const box = buf.subarray(4, 8).toString('ascii');
      return box === 'ftyp' || box === 'moov' || box === 'wide' || box === 'free';
    }
    case 'video/webm':
      return buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3;
    case 'video/ogg':
      return buf.subarray(0, 4).toString('ascii') === 'OggS';
    default:
      return false;
  }
}

const storage = multer.memoryStorage();

const rawMulter = multer({
  storage,
  limits: { fileSize: env.maxFileSizeMb * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (!ALLOWED_MIMES.has(file.mimetype) || !ALLOWED_EXTS.has(ext)) {
      const err = new Error('Unsupported file type. Allowed: JPG, PNG, WEBP, GIF, PDF, MP4, WEBM, MOV.');
      err.statusCode = 400;
      return cb(err);
    }
    return cb(null, true);
  },
});

const MIME_TO_EXT = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'application/pdf': '.pdf',
  'video/mp4': '.mp4',
  'video/webm': '.webm',
  'video/quicktime': '.mov',
};

export const uploadMiddleware = {
  single: (fieldName) => (req, res, next) => {
    rawMulter.single(fieldName)(req, res, (err) => {
      if (err) return next(err);
      if (!req.file) return next();
      try {
        const header = req.file.buffer.subarray(0, 16);
        if (!matchesMagicBytes(header, req.file.mimetype)) {
          const sigErr = new Error('File content does not match its declared file type');
          sigErr.statusCode = 400;
          return next(sigErr);
        }
        const canonicalExt =
          MIME_TO_EXT[req.file.mimetype] ||
          path.extname(req.file.originalname || '').toLowerCase().replace(/[^a-z0-9.]/g, '');
        req.file.filename = `${Date.now()}-${crypto.randomUUID()}${canonicalExt}`;
        return next();
      } catch (readErr) {
        return next(readErr);
      }
    });
  },
};

export { uploadRoot };
