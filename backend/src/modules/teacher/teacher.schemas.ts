import { z } from 'zod';

// ---------- Course ----------
export const createCourseSchema = z.object({
  title: z
    .string()
    .min(5, 'Title must be at least 5 characters')
    .max(200, 'Title must be 200 characters or less')
    .trim(),
  description: z
    .string()
    .min(20, 'Description must be at least 20 characters')
    .max(5000, 'Description must be 5000 characters or less')
    .trim(),
  categoryId: z.string().uuid('Invalid category'),
  level: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']),
  language: z.enum(['en', 'fr', 'ar', 'so']),
  thumbnailUrl: z.string().url('Must be a valid URL').max(500).optional(),
});

export const updateCourseSchema = createCourseSchema.partial();

// ---------- Module ----------
export const createModuleSchema = z.object({
  title: z
    .string()
    .min(3, 'Module title must be at least 3 characters')
    .max(200, 'Module title must be 200 characters or less')
    .trim(),
});

export const updateModuleSchema = createModuleSchema.partial();

export const reorderModulesSchema = z.object({
  moduleIds: z
    .array(z.string().uuid())
    .min(1, 'At least one module is required'),
});

// ---------- Lesson ----------
export const createLessonSchema = z
  .object({
    type: z.enum(['VIDEO', 'TEXT', 'PDF']),
    title: z
      .string()
      .min(3, 'Lesson title must be at least 3 characters')
      .max(200, 'Lesson title must be 200 characters or less')
      .trim(),
    contentUrl: z.string().url('Must be a valid URL').max(500).optional(),
    contentText: z.string().min(10, 'Text content must be at least 10 characters').optional(),
    durationSeconds: z.number().int().min(1).max(36000).optional(),
    isPreview: z.boolean().default(false),
  })
  .superRefine((data, ctx) => {
    if ((data.type === 'VIDEO' || data.type === 'PDF') && !data.contentUrl) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['contentUrl'],
        message: `contentUrl is required for ${data.type} lessons`,
      });
    }
    if (data.type === 'TEXT' && !data.contentText) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['contentText'],
        message: 'contentText is required for TEXT lessons',
      });
    }
  });

export const updateLessonSchema = z.object({
  title: z.string().min(3).max(200).trim().optional(),
  contentUrl: z.string().url('Must be a valid URL').max(500).optional(),
  contentText: z.string().min(10).optional(),
  durationSeconds: z.number().int().min(1).max(36000).optional(),
  isPreview: z.boolean().optional(),
});

export const reorderLessonsSchema = z.object({
  lessonIds: z.array(z.string().uuid()).min(1, 'At least one lesson is required'),
});

// ---------- Types ----------
export type CreateCourseInput = z.infer<typeof createCourseSchema>;
export type UpdateCourseInput = z.infer<typeof updateCourseSchema>;
export type CreateModuleInput = z.infer<typeof createModuleSchema>;
export type UpdateModuleInput = z.infer<typeof updateModuleSchema>;
export type CreateLessonInput = z.infer<typeof createLessonSchema>;
export type UpdateLessonInput = z.infer<typeof updateLessonSchema>;
export type ReorderModulesInput = z.infer<typeof reorderModulesSchema>;
export type ReorderLessonsInput = z.infer<typeof reorderLessonsSchema>;