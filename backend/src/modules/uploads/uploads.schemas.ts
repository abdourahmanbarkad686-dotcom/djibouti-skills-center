import { z } from 'zod';

/**
 * Per-purpose file size limits (bytes).
 * Enforced by multer during upload.
 */
export const MEDIA_LIMITS = {
  VIDEO: 2 * 1024 * 1024 * 1024, // 2 GB
  PDF: 200 * 1024 * 1024, // 200 MB
  AVATAR: 5 * 1024 * 1024, // 5 MB
  COURSE_THUMB: 2 * 1024 * 1024, // 2 MB
  CV: 10 * 1024 * 1024, // 10 MB
  CERT_PDF: 5 * 1024 * 1024, // 5 MB
} as const;

/**
 * Allowed MIME types per purpose.
 */
export const MEDIA_MIME_TYPES = {
  VIDEO: ['video/mp4', 'video/webm', 'video/quicktime', 'video/x-matroska'],
  PDF: ['application/pdf'],
  AVATAR: ['image/jpeg', 'image/png', 'image/webp', 'image/avif'],
  COURSE_THUMB: ['image/jpeg', 'image/png', 'image/webp', 'image/avif'],
  CV: ['application/pdf'],
  CERT_PDF: ['application/pdf'],
} as const;

export const MEDIA_PURPOSES = [
  'VIDEO',
  'PDF',
  'AVATAR',
  'COURSE_THUMB',
  'CV',
  'CERT_PDF',
] as const;

export type MediaPurpose = (typeof MEDIA_PURPOSES)[number];

/** Schema for the `?purpose=` query param on the direct upload endpoint. */
export const directUploadQuerySchema = z.object({
  purpose: z.enum(MEDIA_PURPOSES),
});