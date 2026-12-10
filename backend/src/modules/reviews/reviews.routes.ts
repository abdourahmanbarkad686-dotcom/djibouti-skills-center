import { Router } from 'express';
import { reviewsController } from './reviews.controller.js';
import { validate } from '../../middleware/validate.js';
import {
  createReviewSchema,
  listReviewsQuerySchema,
  listAdminReviewsQuerySchema,
} from './reviews.schemas.js';
import { requireAuth, requireRole } from '../../middleware/auth.js';

const router = Router();

// Public — anyone can see reviews for a course
router.get(
  '/courses/:courseId/reviews',
  validate(listReviewsQuerySchema, 'query'),
  reviewsController.listForCourse,
);

// Students — create/update their own review
router.post(
  '/courses/:courseId/reviews',
  requireAuth,
  requireRole('STUDENT'),
  validate(createReviewSchema),
  reviewsController.createOrUpdate,
);

// Students — delete their own review
router.delete(
  '/reviews/:id',
  requireAuth,
  requireRole('STUDENT'),
  reviewsController.deleteOwn,
);

// Admin — list all reviews
router.get(
  '/admin/reviews',
  requireAuth,
  requireRole('ADMIN'),
  validate(listAdminReviewsQuerySchema, 'query'),
  reviewsController.adminList,
);

// Admin — delete any review
router.delete(
  '/admin/reviews/:id',
  requireAuth,
  requireRole('ADMIN'),
  reviewsController.adminDelete,
);

export { router as reviewsRouter };