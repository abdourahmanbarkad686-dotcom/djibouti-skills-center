import { z } from 'zod';

export const listCoursesQuerySchema = z.object({
  q: z.string().trim().optional(),
  category: z.string().trim().optional(),
  level: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']).optional(),
  language: z.enum(['en', 'fr', 'ar', 'so']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
  sort: z.enum(['newest', 'popular', 'title']).default('newest'),
});

export type ListCoursesQuery = z.infer<typeof listCoursesQuerySchema>;