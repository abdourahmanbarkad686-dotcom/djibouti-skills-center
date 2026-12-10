import { Router } from 'express';
import { studentController } from './student.controller.js';
import { validate } from '../../middleware/validate.js';
import { updateProfileSchema } from './student.schemas.js';
import { requireAuth, requireRole } from '../../middleware/auth.js';

const router = Router();

router.use(requireAuth, requireRole('STUDENT'));

router.get('/courses', studentController.myCourses);
router.get('/profile', studentController.getProfile);
router.patch('/profile', validate(updateProfileSchema), studentController.updateProfile);

export { router as studentRouter };