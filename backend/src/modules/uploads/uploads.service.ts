import fs from 'node:fs/promises';
import path from 'node:path';

import { AppError } from '../../utils/AppError.js';
import { uploadsRepository } from './uploads.repository.js';
import type { MediaPurpose } from './uploads.schemas.js';
import type { Request } from 'express';

const UPLOADS_ROOT = path.resolve(process.cwd(), 'uploads');

async function ensureRoot(): Promise<void> {
  await fs.mkdir(UPLOADS_ROOT, { recursive: true });
}


export const uploadsService = {
  getUploadsRoot(): string {
    return UPLOADS_ROOT;
  },

  async recordUpload(req: Request, purpose: MediaPurpose) {
    if (!req.file) {
      throw new AppError(400, 'NO_FILE', 'No file uploaded');
    }

    await ensureRoot();

    const relative = path
      .relative(UPLOADS_ROOT, req.file.path)
      .replace(/\\/g, '/');

    const url = `${req.protocol}://${req.get('host')}/uploads/${relative}`;

    const media = await uploadsRepository.create({
      ownerId: req.user!.userId,
      url,
      mimeType: req.file.mimetype,
      sizeBytes: BigInt(req.file.size),
      purpose,
    });

    return {
      id: media.id,
      url: media.url,
      mimeType: media.mimeType,
      sizeBytes: Number(media.sizeBytes),
      purpose: media.purpose,
    };
  },

  async deleteMedia(userId: string, mediaId: string) {
    const media = await uploadsRepository.findById(mediaId);
    if (!media) throw new AppError(404, 'MEDIA_NOT_FOUND', 'Media not found');
    if (media.ownerId !== userId) {
      throw new AppError(403, 'AUTH_FORBIDDEN', 'You do not own this media file');
    }

    const marker = '/uploads/';
    const idx = media.url.indexOf(marker);
    if (idx >= 0) {
      const relative = media.url.slice(idx + marker.length);
      const filePath = path.resolve(UPLOADS_ROOT, relative);

      if (filePath.startsWith(UPLOADS_ROOT)) {
        try {
          await fs.unlink(filePath);
        } catch (err) {
          console.error('[FS DELETE FAILED]', err);
        }
      }
    }

    await uploadsRepository.delete(mediaId);
    return { deleted: true };
  },
};