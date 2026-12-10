import { Router } from 'express';
import { analyticsController } from './analytics.controller.js';
import { requireAuth, requireRole } from '../../middleware/auth.js';

const router = Router();

// Teacher
router.get(
  '/teacher/analytics',
  requireAuth,
  requireRole('TEACHER'),
  analyticsController.teacherOverview,
);

router.get(
  '/teacher/analytics/courses/:courseId',
  requireAuth,
  requireRole('TEACHER'),
  analyticsController.teacherCourse,
);

// Admin
router.get(
  '/admin/analytics',
  requireAuth,
  requireRole('ADMIN'),
  analyticsController.adminOverview,
);

export { router as analyticsRouter };