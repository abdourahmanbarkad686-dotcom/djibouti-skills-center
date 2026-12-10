import { z } from 'zod';

const optionalUrl = z.union([z.string().url().max(500), z.literal('')]).optional();

export const updateProfileSchema = z.object({
  fullName: z.string().min(2, 'Name must be at least 2 characters').max(120).optional(),
  bio: z.string().max(2000, 'Bio must be 2000 characters or less').optional(),
  careerGoal: z.string().max(500, 'Career goal must be 500 characters or less').optional(),
  languages: z.array(z.string().min(1).max(40)).max(10).optional(),
  links: z
    .object({
      github: optionalUrl,
      linkedin: optionalUrl,
      portfolio: optionalUrl,
    })
    .optional(),
  cvUrl: optionalUrl,
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;