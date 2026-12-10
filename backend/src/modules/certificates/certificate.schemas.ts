import { z } from 'zod';

export const listCertificatesQuerySchema = z.object({
  q: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type ListCertificatesQuery = z.infer<typeof listCertificatesQuerySchema>;