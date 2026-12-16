import { Router } from 'express';
import { quizController } from './quiz.controller.js';
import { validate } from '../../middleware/validate.js';
import { requireAuth, requireRole } from '../../middleware/auth.js';
import {
  createQuizSchema,
  updateQuizSchema,
  createQuestionSchema,
  updateQuestionSchema,
  createOptionSchema,
  updateOptionSchema,
  submitAttemptSchema,
} from './quiz.schemas.js';

const router = Router();

// ===== Teacher: quiz CRUD =====
router.get(
  '/courses/:courseId/quizzes',
  requireAuth,
  requireRole('TEACHER', 'ADMIN'),
  quizController.listForCourse,
);

router.post(
  '/courses/:courseId/quizzes',
  requireAuth,
  requireRole('TEACHER', 'ADMIN'),
  validate(createQuizSchema),
  quizController.create,
);

router.get(
  '/teacher/quizzes/:quizId',
  requireAuth,
  requireRole('TEACHER', 'ADMIN'),
  quizController.getForTeacher,
);

router.patch(
  '/teacher/quizzes/:quizId',
  requireAuth,
  requireRole('TEACHER', 'ADMIN'),
  validate(updateQuizSchema),
  quizController.update,
);

router.delete(
  '/teacher/quizzes/:quizId',
  requireAuth,
  requireRole('TEACHER', 'ADMIN'),
  quizController.remove,
);

router.post(
  '/teacher/quizzes/:quizId/questions',
  requireAuth,
  requireRole('TEACHER', 'ADMIN'),
  validate(createQuestionSchema),
  quizController.addQuestion,
);

router.patch(
  '/teacher/questions/:questionId',
  requireAuth,
  requireRole('TEACHER', 'ADMIN'),
  validate(updateQuestionSchema),
  quizController.updateQuestion,
);

router.delete(
  '/teacher/questions/:questionId',
  requireAuth,
  requireRole('TEACHER', 'ADMIN'),
  quizController.removeQuestion,
);

router.post(
  '/teacher/questions/:questionId/options',
  requireAuth,
  requireRole('TEACHER', 'ADMIN'),
  validate(createOptionSchema),
  quizController.addOption,
);

router.patch(
  '/teacher/options/:optionId',
  requireAuth,
  requireRole('TEACHER', 'ADMIN'),
  validate(updateOptionSchema),
  quizController.updateOption,
);

router.delete(
  '/teacher/options/:optionId',
  requireAuth,
  requireRole('TEACHER', 'ADMIN'),
  quizController.removeOption,
);

// ===== Student: take quiz =====
router.get(
  '/quizzes/:quizId/take',
  requireAuth,
  requireRole('STUDENT'),
  quizController.getForStudent,
);

router.post(
  '/quizzes/:quizId/attempts',
  requireAuth,
  requireRole('STUDENT'),
  validate(submitAttemptSchema),
  quizController.submitAttempt,
);

export { router as quizRouter };