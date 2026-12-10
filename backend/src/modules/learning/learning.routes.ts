import { Router } from 'express';
import { learningController } from './learning.controller.js';
import { requireAuth, requireRole } from '../../middleware/auth.js';

const router = Router();

// All learning routes require an authenticated student
router.get(
  '/courses/:courseId/learn',
  requireAuth,
  requireRole('STUDENT'),
  learningController.getLearnContent,
);

router.get(
  '/courses/:courseId/progress',
  requireAuth,
  requireRole('STUDENT'),
  learningController.getProgress,
);

router.post(
  '/lessons/:lessonId/progress',
  requireAuth,
  requireRole('STUDENT'),
  learningController.markComplete,
);

router.delete(
  '/lessons/:lessonId/progress',
  requireAuth,
  requireRole('STUDENT'),
  learningController.markIncomplete,
);

export { router as learningRouter };