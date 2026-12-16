import type { Request, Response } from 'express';
import * as quizService from './quiz.service.js';

type CourseIdParams = { courseId: string };
type QuizIdParams = { quizId: string };
type QuestionIdParams = { questionId: string };
type OptionIdParams = { optionId: string };

export const quizController = {
  // ===== Teacher =====
  async listForCourse(req: Request<CourseIdParams>, res: Response): Promise<void> {
    const data = await quizService.listQuizzesForCourse(
      req.params.courseId,
      req.user!.userId,
      req.user!.role,
    );
    res.json({ success: true, data });
  },

  async getForTeacher(req: Request<QuizIdParams>, res: Response): Promise<void> {
    const data = await quizService.getQuizForTeacher(
      req.params.quizId,
      req.user!.userId,
      req.user!.role,
    );
    res.json({ success: true, data });
  },

  async create(req: Request<CourseIdParams>, res: Response): Promise<void> {
    const data = await quizService.createQuiz(
      req.params.courseId,
      req.body,
      req.user!.userId,
      req.user!.role,
    );
    res.status(201).json({ success: true, data });
  },

  async update(req: Request<QuizIdParams>, res: Response): Promise<void> {
    const data = await quizService.updateQuiz(
      req.params.quizId,
      req.body,
      req.user!.userId,
      req.user!.role,
    );
    res.json({ success: true, data });
  },

  async remove(req: Request<QuizIdParams>, res: Response): Promise<void> {
    await quizService.deleteQuiz(req.params.quizId, req.user!.userId, req.user!.role);
    res.json({ success: true, data: null });
  },

  async addQuestion(req: Request<QuizIdParams>, res: Response): Promise<void> {
    const data = await quizService.addQuestion(
      req.params.quizId,
      req.body.text,
      req.user!.userId,
      req.user!.role,
    );
    res.status(201).json({ success: true, data });
  },

  async updateQuestion(req: Request<QuestionIdParams>, res: Response): Promise<void> {
    const data = await quizService.updateQuestion(
      req.params.questionId,
      req.body.text,
      req.user!.userId,
      req.user!.role,
    );
    res.json({ success: true, data });
  },

  async removeQuestion(req: Request<QuestionIdParams>, res: Response): Promise<void> {
    await quizService.deleteQuestion(req.params.questionId, req.user!.userId, req.user!.role);
    res.json({ success: true, data: null });
  },

  async addOption(req: Request<QuestionIdParams>, res: Response): Promise<void> {
    const data = await quizService.addOption(
      req.params.questionId,
      req.body,
      req.user!.userId,
      req.user!.role,
    );
    res.status(201).json({ success: true, data });
  },

  async updateOption(req: Request<OptionIdParams>, res: Response): Promise<void> {
    const data = await quizService.updateOption(
      req.params.optionId,
      req.body,
      req.user!.userId,
      req.user!.role,
    );
    res.json({ success: true, data });
  },

  async removeOption(req: Request<OptionIdParams>, res: Response): Promise<void> {
    await quizService.deleteOption(req.params.optionId, req.user!.userId, req.user!.role);
    res.json({ success: true, data: null });
  },

  // ===== Student =====
  async getForStudent(req: Request<QuizIdParams>, res: Response): Promise<void> {
    const data = await quizService.getQuizForStudent(req.params.quizId, req.user!.userId);
    res.json({ success: true, data });
  },

  async submitAttempt(req: Request<QuizIdParams>, res: Response): Promise<void> {
    const data = await quizService.submitAttempt(
      req.params.quizId,
      req.user!.userId,
      req.body.answers,
    );
    res.status(201).json({ success: true, data });
  },
};