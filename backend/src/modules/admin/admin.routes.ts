import { Router } from 'express';
import { adminController } from './admin.controller.js';
import { validate } from '../../middleware/validate.js';
import {
  listCoursesQuerySchema,
  listUsersQuerySchema,
  rejectCourseSchema,
  updateUserStatusSchema,
  createCategorySchema,
  updateCategorySchema,
  createSkillSchema,
  updateSkillSchema,
  listAuditLogsQuerySchema,
} from './admin.schemas.js';
import { requireAuth, requireRole } from '../../middleware/auth.js';

const router = Router();

router.use(requireAuth, requireRole('ADMIN'));

// ---------- Dashboard ----------
router.get('/dashboard', adminController.dashboard);

// ---------- Courses ----------
router.get(
  '/courses',
  validate(listCoursesQuerySchema, 'query'),
  adminController.listCourses,
);
// IMPORTANT: /pending must come BEFORE /:id so Express doesn't treat
// "pending" as a course ID.
router.get(
  '/courses/pending',
  validate(listCoursesQuerySchema, 'query'),
  adminController.listPendingCourses,
);
router.get('/courses/:id', adminController.getCourse);
router.post('/courses/:id/approve', adminController.approveCourse);
router.post(
  '/courses/:id/reject',
  validate(rejectCourseSchema),
  adminController.rejectCourse,
);

// ---------- Users ----------
router.get('/users', validate(listUsersQuerySchema, 'query'), adminController.listUsers);
router.patch(
  '/users/:id/status',
  validate(updateUserStatusSchema),
  adminController.updateUserStatus,
);

// ---------- Categories ----------
router.get('/categories', adminController.listCategories);
router.post(
  '/categories',
  validate(createCategorySchema),
  adminController.createCategory,
);
router.patch(
  '/categories/:id',
  validate(updateCategorySchema),
  adminController.updateCategory,
);
router.delete('/categories/:id', adminController.deleteCategory);

// ---------- Skills ----------
router.get('/skills', adminController.listSkills);
router.post('/skills', validate(createSkillSchema), adminController.createSkill);
router.patch('/skills/:id', validate(updateSkillSchema), adminController.updateSkill);
router.delete('/skills/:id', adminController.deleteSkill);

// ---------- Audit ----------
router.get(
  '/audit-logs',
  validate(listAuditLogsQuerySchema, 'query'),
  adminController.listAuditLogs,
);

export { router as adminRouter };