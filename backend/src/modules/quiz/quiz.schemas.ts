import { z } from 'zod';

export const createQuizSchema = z.object({
  title: z.string().min(3).max(200),
  passingScore: z.number().int().min(1).max(100).default(70),
  maxAttempts: z.number().int().min(1).max(10).default(3),
});

export const updateQuizSchema = z.object({
  title: z.string().min(3).max(200).optional(),
  passingScore: z.number().int().min(1).max(100).optional(),
  maxAttempts: z.number().int().min(1).max(10).optional(),
});

export const createQuestionSchema = z.object({
  text: z.string().min(3).max(1000),
});

export const updateQuestionSchema = z.object({
  text: z.string().min(3).max(1000),
});

export const createOptionSchema = z.object({
  text: z.string().min(1).max(500),
  isCorrect: z.boolean().default(false),
});

export const updateOptionSchema = z.object({
  text: z.string().min(1).max(500).optional(),
  isCorrect: z.boolean().optional(),
});

export const submitAttemptSchema = z.object({
  answers: z
    .array(
      z.object({
        questionId: z.string().min(1),
        optionId: z.string().min(1),
      }),
    )
    .min(1),
});