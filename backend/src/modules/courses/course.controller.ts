import type { Request, Response } from 'express';
import { courseService } from './course.service.js';
import type { ListCoursesQuery } from './course.schemas.js';

type SlugParams = { slug: string };
type IdParams = { id: string };

export const courseController = {
  async list(req: Request, res: Response): Promise<void> {
    const query = req.query as unknown as ListCoursesQuery;
    const result = await courseService.list(query);
    res.json({ success: true, data: result.items, meta: result.meta });
  },

  async getBySlug(req: Request<SlugParams>, res: Response): Promise<void> {
    const { slug } = req.params;
    const viewerId = req.user?.userId;
    const course = await courseService.getBySlug(slug, viewerId);
    res.json({ success: true, data: course });
  },

  async enroll(req: Request<IdParams>, res: Response): Promise<void> {
    const { id } = req.params;
    const userId = req.user!.userId;
    const result = await courseService.enroll(userId, id);
    res.status(201).json({ success: true, data: result });
  },

  async unenroll(req: Request<IdParams>, res: Response): Promise<void> {
    const { id } = req.params;
    const userId = req.user!.userId;
    await courseService.unenroll(userId, id);
    res.status(204).send();
  },

  async myCourses(req: Request, res: Response): Promise<void> {
    const userId = req.user!.userId;
    const courses = await courseService.myCourses(userId);
    res.json({ success: true, data: courses });
  },
};