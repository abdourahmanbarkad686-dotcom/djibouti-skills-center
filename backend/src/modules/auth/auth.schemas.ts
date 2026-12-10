import { z } from 'zod';

export const registerSchema = z.object({
  email: z
    .string()
    .email('Invalid email address')
    .max(255)
    .toLowerCase()
    .trim(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(100, 'Password must be at most 100 characters')
    .regex(/[A-Z]/, 'Password must contain an uppercase letter')
    .regex(/[a-z]/, 'Password must contain a lowercase letter')
    .regex(/[0-9]/, 'Password must contain a number'),
  fullName: z
    .string()
    .min(2, 'Full name must be at least 2 characters')
    .max(120, 'Full name must be at most 120 characters')
    .trim(),
  role: z.enum(['STUDENT', 'TEACHER'], {
    errorMap: () => ({ message: 'Role must be STUDENT or TEACHER' }),
  }),
  preferredLocale: z.enum(['en', 'fr', 'ar', 'so']).default('en'),
});

export const loginSchema = z.object({
  email: z
    .string()
    .email('Invalid email address')
    .toLowerCase()
    .trim(),
  password: z.string().min(1, 'Password is required'),
});

export const updateLocaleSchema = z.object({
  preferredLocale: z.enum(['en', 'fr', 'ar', 'so']),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type UpdateLocaleInput = z.infer<typeof updateLocaleSchema>;