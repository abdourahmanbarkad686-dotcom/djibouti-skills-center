import path from 'node:path';
import { mkdir } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { Router, type Request, type Response, type NextFunction } from 'express';
import multer from 'multer';
import { uploadsController } from './uploads.controller.js';
import {
  MEDIA_LIMITS,
  MEDIA_MIME_TYPES,
  MEDIA_PURPOSES,
  type MediaPurpose,
} from './uploads.schemas.js';
import { requireAuth, requireRole } from '../../middleware/auth.js';
import { AppError } from '../../utils/AppError.js';

const router = Router();

const UPLOADS_ROOT = path.resolve(process.cwd(), 'uploads');

function sanitizeFilename(name: string): string {
  return (
    name
      .replace(/[^a-zA-Z0-9._-]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 200) || 'file'
  );
}

function createUploader(purpose: MediaPurpose) {
  const storage = multer.diskStorage({
    destination: async (req, _file, cb) => {
      const userId = req.user!.userId;
      const dir = path.join(UPLOADS_ROOT, purpose.toLowerCase(), userId);
      try {
        await mkdir(dir, { recursive: true });
        cb(null, dir);
      } catch (err) {
        cb(err as Error, '');
      }
    },
    filename: (_req, file, cb) => {
      const uuid = randomUUID();
      const safe = sanitizeFilename(file.originalname);
      cb(null, `${uuid}-${safe}`);
    },
  });

  const allowed = MEDIA_MIME_TYPES[purpose] as readonly string[];

  return multer({
    storage,
    limits: { fileSize: MEDIA_LIMITS[purpose] },
    fileFilter: (_req, file, cb) => {
      if (!allowed.includes(file.mimetype)) {
        return cb(
          new AppError(
            400,
            'INVALID_MIME',
            `File type not allowed. Expected one of: ${allowed.join(', ')}`,
          ),
        );
      }
      cb(null, true);
    },
  });
}

function dynamicUpload(req: Request, res: Response, next: NextFunction): void {
  const purpose = req.query.purpose as string;

  if (!purpose || !MEDIA_PURPOSES.includes(purpose as MediaPurpose)) {
    next(
      new AppError(
        400,
        'INVALID_PURPOSE',
        `purpose must be one of: ${MEDIA_PURPOSES.join(', ')}`,
      ),
    );
    return;
  }

  const uploader = createUploader(purpose as MediaPurpose);
  uploader.single('file')(req, res, (err) => {
    if (err) {
      next(err);
      return;
    }
    next();
  });
}

router.post(
  '/direct',
  requireAuth,
  requireRole('TEACHER', 'COMPANY', 'STUDENT'),
  dynamicUpload,
  uploadsController.direct,
);

router.delete('/:id', requireAuth, uploadsController.deleteMedia);

export { router as uploadsRouter };