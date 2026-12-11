import { prisma } from '../../config/database.js';
import type { MediaPurpose } from './uploads.schemas.js';

export const uploadsRepository = {
  create(data: {
    ownerId: string;
    url: string;
    mimeType: string;
    sizeBytes: bigint;
    purpose: MediaPurpose;
  }) {
    return prisma.mediaFile.create({ data });
  },

  findById(id: string) {
    return prisma.mediaFile.findUnique({ where: { id } });
  },

  delete(id: string) {
    return prisma.mediaFile.delete({ where: { id } });
  },
};