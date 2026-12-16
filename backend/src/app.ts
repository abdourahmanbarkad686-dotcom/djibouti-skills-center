import path from 'node:path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import pinoHttp from 'pino-http';
import { env, allowedOrigins } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { globalLimiter } from './middleware/rateLimiter.js';

import { authRouter } from './modules/auth/auth.routes.js';
import { courseRouter } from './modules/courses/course.routes.js';
import { studentRouter } from './modules/student/student.routes.js';
import { teacherRouter } from './modules/teacher/teacher.routes.js';
import { categoriesRouter } from './modules/categories/categories.routes.js';
import { learningRouter } from './modules/learning/learning.routes.js';
import { certificateRouter } from './modules/certificates/certificate.routes.js';
import { careerRouter } from './modules/career/career.routes.js';
import { adminRouter } from './modules/admin/admin.routes.js';
import { searchRouter } from './modules/search/search.routes.js';
import { notificationsRouter } from './modules/notifications/notifications.routes.js';
import { reviewsRouter } from './modules/reviews/reviews.routes.js';
import { analyticsRouter } from './modules/analytics/analytics.routes.js';
import { skillsRouter } from './modules/skills/skills.routes.js';
import { uploadsRouter } from './modules/uploads/uploads.routes.js';
import { quizRouter } from './modules/quiz/quiz.routes.js';

export function createApp(): express.Express {
  const app = express();

  // Behind Vercel/Railway/Render proxies so req.protocol is HTTPS in prod
  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", "'unsafe-inline'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: [
            "'self'",
            'data:',
            'https:',
            'http://localhost:4000',
            'http://localhost:5173',
            'http://localhost:4173',
          ],
          mediaSrc: [
            "'self'",
            'https:',
            'blob:',
            'http://localhost:4000',
            'http://localhost:5173',
            'http://localhost:4173',
          ],
          frameSrc: [
            "'self'",
            'https:',
            'http://localhost:4000',
            'http://localhost:5173',
            'http://localhost:4173',
          ],
          fontSrc: ["'self'", 'https:', 'data:'],
          connectSrc: ["'self'", 'https:', 'http://localhost:4000'],
          objectSrc: ["'none'"],
          baseUri: ["'self'"],
          formAction: ["'self'"],
          frameAncestors: ["'self'"],
        },
      },
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  app.use(
    cors({
      origin: (origin, cb) => {
        if (!origin) return cb(null, true);
        if (allowedOrigins.includes(origin)) return cb(null, true);
        cb(new Error(`Origin ${origin} is not allowed by CORS`));
      },
      credentials: true,
    }),
  );

  app.use(express.json({ limit: '10mb' }));
  app.use(cookieParser());

  // Skip noisy HTTP logs in test mode
  if (env.NODE_ENV !== 'test') {
    app.use(pinoHttp());
  }

  app.use(
    '/uploads',
    express.static(path.resolve(process.cwd(), 'uploads'), {
      maxAge: '1d',
      setHeaders: (res) => {
        if (allowedOrigins.length > 0) {
          res.setHeader('Access-Control-Allow-Origin', allowedOrigins[0]);
        }
        res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
      },
    }),
  );

  // Disable rate limiting in test mode (we don't want 429s in the middle of a test run)
  if (env.NODE_ENV !== 'test') {
    app.use('/api/v1', globalLimiter);
  }

  app.get('/api/v1/health', (_req, res) => {
    res.json({
      success: true,
      data: {
        status: 'ok',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        env: env.NODE_ENV,
      },
    });
  });

  app.use('/api/v1/auth', authRouter);
  app.use('/api/v1/courses', courseRouter);
  app.use('/api/v1/student', studentRouter);
  app.use('/api/v1/teacher', teacherRouter);
  app.use('/api/v1/categories', categoriesRouter);
  app.use('/api/v1/skills', skillsRouter);
  app.use('/api/v1/search', searchRouter);
  app.use('/api/v1/notifications', notificationsRouter);
  app.use('/api/v1/uploads', uploadsRouter);
  app.use('/api/v1', learningRouter);
  app.use('/api/v1', certificateRouter);
  app.use('/api/v1', careerRouter);
  app.use('/api/v1', quizRouter);
  app.use('/api/v1/admin', adminRouter);
  app.use('/api/v1', reviewsRouter);
  app.use('/api/v1', analyticsRouter);

  app.use((_req, res) => {
    res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Route not found' },
    });
  });

  app.use(errorHandler);

  return app;
}