import type { Request, Response } from 'express';
import { uploadsService } from './uploads.service.js';
import type { MediaPurpose } from './uploads.schemas.js';

type IdParams = { id: string };

export const uploadsController = {
  /**
   * POST /api/v1/uploads/direct?purpose=VIDEO
   * Multipart body: one field named `file`
   * Multer has already processed and saved the file before this runs.
   */
  async direct(req: Request, res: Response): Promise<void> {
    const purpose = req.query.purpose as MediaPurpose;
    const media = await uploadsService.recordUpload(req, purpose);
    res.status(201).json({ success: true, data: media });
  },

  async deleteMedia(req: Request<IdParams>, res: Response): Promise<void> {
    const userId = req.user!.userId;
    await uploadsService.deleteMedia(userId, req.params.id);
    res.status(204).send();
  },
};