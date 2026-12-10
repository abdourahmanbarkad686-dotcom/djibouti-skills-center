import { z } from 'zod';

// ---------- Company ----------
export const companyProfileSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(200).trim(),
  description: z.string().max(3000).trim().optional(),
  logoUrl: z.string().url('Must be a valid URL').max(500).or(z.literal('')).optional(),
  website: z.string().url('Must be a valid URL').max(500).or(z.literal('')).optional(),
  industry: z.string().max(100).trim().optional(),
  size: z.enum(['1-10', '11-50', '51-200', '201-500', '500+']).optional(),
  location: z.string().max(200).trim().optional(),
});

export const rejectCompanySchema = z.object({
  reason: z.string().min(10, 'Reason must be at least 10 characters').max(500).trim(),
});

// ---------- Job ----------
export const createJobSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters').max(200).trim(),
  description: z.string().min(20, 'Description must be at least 20 characters').max(5000).trim(),
  requirements: z.string().max(3000).trim().optional(),
  type: z.enum(['JOB', 'INTERNSHIP']).default('JOB'),
  level: z.enum(['ENTRY', 'MID', 'SENIOR', 'LEAD']).default('MID'),
  location: z.string().max(200).trim().optional(),
  isRemote: z.boolean().default(false),
  salaryMin: z.number().int().min(0).max(100_000_000).optional(),
  salaryMax: z.number().int().min(0).max(100_000_000).optional(),
  currency: z.string().max(10).trim().optional(),
  deadline: z.coerce.date().optional(),
});

export const updateJobSchema = createJobSchema.partial();

export const listJobsQuerySchema = z.object({
  q: z.string().trim().optional(),
  type: z.enum(['JOB', 'INTERNSHIP']).optional(),
  level: z.enum(['ENTRY', 'MID', 'SENIOR', 'LEAD']).optional(),
  remote: z.enum(['true', 'false']).optional(),
  company: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

// ---------- Application ----------
export const applySchema = z.object({
  coverLetter: z.string().min(30, 'Cover letter must be at least 30 characters').max(3000).trim(),
  cvUrl: z.string().url('Must be a valid URL').max(500).or(z.literal('')).optional(),
});

export const updateApplicationStatusSchema = z.object({
  status: z.enum(['PENDING', 'REVIEWED', 'SHORTLISTED', 'ACCEPTED', 'REJECTED']),
  companyNote: z.string().max(1000).trim().optional(),
});

// ---------- Skills ----------
export const addStudentSkillSchema = z.object({
  skillId: z.string().uuid('Invalid skill'),
});

// ---------- Types ----------
export type CompanyProfileInput = z.infer<typeof companyProfileSchema>;
export type RejectCompanyInput = z.infer<typeof rejectCompanySchema>;
export type CreateJobInput = z.infer<typeof createJobSchema>;
export type UpdateJobInput = z.infer<typeof updateJobSchema>;
export type ListJobsQuery = z.infer<typeof listJobsQuerySchema>;
export type ApplyInput = z.infer<typeof applySchema>;
export type UpdateApplicationStatusInput = z.infer<typeof updateApplicationStatusSchema>;
export const listAdminCompaniesQuerySchema = z.object({
  verified: z.enum(['true', 'false']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});