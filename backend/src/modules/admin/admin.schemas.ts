import { z } from 'zod';

// ---------- Courses ----------
export const listCoursesQuerySchema = z.object({
  status: z
    .enum(['DRAFT', 'PENDING_REVIEW', 'APPROVED', 'PUBLISHED', 'REJECTED', 'ARCHIVED'])
    .optional(),
  q: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const rejectCourseSchema = z.object({
  reason: z
    .string()
    .min(10, 'Rejection reason must be at least 10 characters')
    .max(500, 'Rejection reason must be 500 characters or less')
    .trim(),
});

// ---------- Users ----------
export const listUsersQuerySchema = z.object({
  role: z.enum(['STUDENT', 'TEACHER', 'ADMIN', 'INSTITUTE', 'COMPANY']).optional(),
  status: z.enum(['ACTIVE', 'SUSPENDED', 'PENDING']).optional(),
  q: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const updateUserStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'SUSPENDED']),
});

// ---------- Categories ----------
export const createCategorySchema = z.object({
  name: z.string().min(2).max(80).trim(),
  description: z.string().max(500).trim().optional(),
});

export const updateCategorySchema = createCategorySchema.partial();

// ---------- Skills ----------
export const createSkillSchema = z.object({
  name: z.string().min(1).max(80).trim(),
});

export const updateSkillSchema = createSkillSchema.partial();

// ---------- Audit ----------
export const listAuditLogsQuerySchema = z.object({
  action: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(30),
});

// ---------- Types ----------
export type ListCoursesQuery = z.infer<typeof listCoursesQuerySchema>;
export type RejectCourseInput = z.infer<typeof rejectCourseSchema>;
export type ListUsersQuery = z.infer<typeof listUsersQuerySchema>;
export type UpdateUserStatusInput = z.infer<typeof updateUserStatusSchema>;
export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
export type CreateSkillInput = z.infer<typeof createSkillSchema>;
export type UpdateSkillInput = z.infer<typeof updateSkillSchema>;
export type ListAuditLogsQuery = z.infer<typeof listAuditLogsQuerySchema>;