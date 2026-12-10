import { Router } from 'express';
import { teacherController } from './teacher.controller.js';
import { validate } from '../../middleware/validate.js';
import {
  createCourseSchema,
  updateCourseSchema,
  createModuleSchema,
  updateModuleSchema,
  reorderModulesSchema,
  createLessonSchema,
  updateLessonSchema,
  reorderLessonsSchema,
} from './teacher.schemas.js';
import { requireAuth, requireRole } from '../../middleware/auth.js';

const router = Router();

router.use(requireAuth, requireRole('TEACHER'));

// ---------- Courses ----------
router.get('/courses', teacherController.listCourses);
router.post('/courses', validate(createCourseSchema), teacherController.createCourse);
router.get('/courses/:id', teacherController.getCourse);
router.patch('/courses/:id', validate(updateCourseSchema), teacherController.updateCourse);
router.delete('/courses/:id', teacherController.deleteCourse);
router.post('/courses/:id/submit', teacherController.submitCourse);

// ---------- Modules (nested under course) ----------
router.post(
  '/courses/:courseId/modules',
  validate(createModuleSchema),
  teacherController.createModule,
);
router.post(
  '/courses/:courseId/modules/reorder',
  validate(reorderModulesSchema),
  teacherController.reorderModules,
);

// ---------- Modules (direct) ----------
router.patch('/modules/:id', validate(updateModuleSchema), teacherController.updateModule);
router.delete('/modules/:id', teacherController.deleteModule);

// ---------- Lessons (nested under module) ----------
router.post(
  '/modules/:moduleId/lessons',
  validate(createLessonSchema),
  teacherController.createLesson,
);
router.post(
  '/modules/:moduleId/lessons/reorder',
  validate(reorderLessonsSchema),
  teacherController.reorderLessons,
);

// ---------- Lessons (direct) ----------
router.patch('/lessons/:id', validate(updateLessonSchema), teacherController.updateLesson);
router.delete('/lessons/:id', teacherController.deleteLesson);

export { router as teacherRouter };