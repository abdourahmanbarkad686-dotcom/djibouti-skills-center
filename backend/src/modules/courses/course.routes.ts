import { Router } from 'express';
import { courseController } from './course.controller.js';
import { validate } from '../../middleware/validate.js';
import { listCoursesQuerySchema } from './course.schemas.js';
import { requireAuth, requireRole } from '../../middleware/auth.js';

const router = Router();

// Public — anyone can browse the catalog
router.get('/', validate(listCoursesQuerySchema, 'query'), courseController.list);

// Public — anyone can view a published course's details
router.get('/:slug', courseController.getBySlug);

// Student-only — enroll / unenroll
router.post('/:id/enroll', requireAuth, requireRole('STUDENT'), courseController.enroll);
router.delete('/:id/enroll', requireAuth, requireRole('STUDENT'), courseController.unenroll);

export { router as courseRouter };