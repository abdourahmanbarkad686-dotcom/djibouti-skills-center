import type { Request, Response } from 'express';
import { learningService } from './learning.service.js';

type CourseIdParams = { courseId: string };
type LessonIdParams = { lessonId: string };

export const learningController = {
  async getLearnContent(req: Request<CourseIdParams>, res: Response): Promise<void> {
    const userId = req.user!.userId;
    const content = await learningService.getLearnContent(userId, req.params.courseId);
    res.json({ success: true, data: content });
  },

  async getProgress(req: Request<CourseIdParams>, res: Response): Promise<void> {
    const userId = req.user!.userId;
    const progress = await learningService.getProgress(userId, req.params.courseId);
    res.json({ success: true, data: progress });
  },

  async markComplete(req: Request<LessonIdParams>, res: Response): Promise<void> {
    const userId = req.user!.userId;
    const result = await learningService.markLessonComplete(userId, req.params.lessonId);
    res.json({ success: true, data: result });
  },

  async markIncomplete(req: Request<LessonIdParams>, res: Response): Promise<void> {
    const userId = req.user!.userId;
    const result = await learningService.markLessonIncomplete(userId, req.params.lessonId);
    res.json({ success: true, data: result });
  },
};