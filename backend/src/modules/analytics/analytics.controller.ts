import type { Request, Response } from 'express';
import { analyticsService } from './analytics.service.js';

type CourseIdParams = { courseId: string };

export const analyticsController = {
  async teacherOverview(req: Request, res: Response): Promise<void> {
    const instructorId = req.user!.userId;
    const data = await analyticsService.teacherOverview(instructorId);
    res.json({ success: true, data });
  },

  async teacherCourse(req: Request<CourseIdParams>, res: Response): Promise<void> {
    const instructorId = req.user!.userId;
    const data = await analyticsService.teacherCourseDetail(
      instructorId,
      req.params.courseId,
    );
    res.json({ success: true, data });
  },

  async adminOverview(_req: Request, res: Response): Promise<void> {
    const data = await analyticsService.adminOverview();
    res.json({ success: true, data });
  },
};