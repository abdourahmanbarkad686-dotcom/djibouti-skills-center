import rateLimit from 'express-rate-limit';
import type { Request, Response, NextFunction } from 'express';
import { env } from '../config/env.js';

const isTest = env.NODE_ENV === 'test';

/**
 * No-op middleware used in test mode.
 * Tests fire many requests in seconds — the real limiters would block them.
 * Production and development still get the real rate limits.
 */
const noop = (_req: Request, _res: Response, next: NextFunction): void => {
  next();
};

/**
 * Global limiter — applied to all API routes.
 * 300 requests per 15 minutes per IP.
 */
export const globalLimiter: ReturnType<typeof rateLimit> | typeof noop = isTest
  ? noop
  : rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 300,
      standardHeaders: true,
      legacyHeaders: false,
      message: {
        success: false,
        error: {
          code: 'RATE_LIMITED',
          message: 'Too many requests, please try again later.',
        },
      },
    });

/**
 * Strict limiter for auth endpoints — login, register.
 * 10 attempts per 15 minutes per IP.
 */
export const authLimiter: ReturnType<typeof rateLimit> | typeof noop = isTest
  ? noop
  : rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 10,
      standardHeaders: true,
      legacyHeaders: false,
      message: {
        success: false,
        error: {
          code: 'RATE_LIMITED',
          message: 'Too many authentication attempts. Try again in 15 minutes.',
        },
      },
    });