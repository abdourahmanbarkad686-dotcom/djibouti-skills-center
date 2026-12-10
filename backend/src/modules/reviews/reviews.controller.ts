import type { Request, Response } from 'express';
import { reviewsService } from './reviews.service.js';
import type {
  CreateReviewInput,
  ListReviewsQuery,
  ListAdminReviewsQuery,
} from './reviews.schemas.js';

type CourseIdParams = { courseId: string };
type IdParams = { id: string };

export const reviewsController = {
  async listForCourse(req: Request<CourseIdParams>, res: Response): Promise<void> {
    const query = req.query as unknown as ListReviewsQuery;
    const result = await reviewsService.listForCourse(req.params.courseId, {
      page: query.page,
      limit: query.limit,
    });
    res.json({
      success: true,
      data: result.items,
      meta: result.meta,
      averageRating: result.averageRating,
    });
  },

  async createOrUpdate(req: Request<CourseIdParams>, res: Response): Promise<void> {
    const userId = req.user!.userId;
    const input = req.body as CreateReviewInput;
    const result = await reviewsService.createOrUpdate(
      userId,
      req.params.courseId,
      input.rating,
      input.comment,
    );
    res.status(201).json({ success: true, data: result });
  },

  async deleteOwn(req: Request<IdParams>, res: Response): Promise<void> {
    const userId = req.user!.userId;
    await reviewsService.deleteOwn(userId, req.params.id);
    res.status(204).send();
  },

  async adminList(req: Request, res: Response): Promise<void> {
    const query = req.query as unknown as ListAdminReviewsQuery;
    const result = await reviewsService.adminList({
      page: query.page,
      limit: query.limit,
      q: query.q,
    });
    res.json({ success: true, data: result.items, meta: result.meta });
  },

  async adminDelete(req: Request<IdParams>, res: Response): Promise<void> {
    const adminId = req.user!.userId;
    await reviewsService.adminDelete(adminId, req.params.id);
    res.status(204).send();
  },
};