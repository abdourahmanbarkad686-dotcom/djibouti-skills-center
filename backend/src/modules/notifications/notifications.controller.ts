import type { Request, Response } from 'express';
import { notificationsService } from './notifications.service.js';

type IdParams = { id: string };

export const notificationsController = {
  async list(req: Request, res: Response): Promise<void> {
    const userId = req.user!.userId;
    const limitRaw = req.query.limit;
    const limit = Math.min(
      100,
      Math.max(1, Number(limitRaw) || 50),
    );
    const items = await notificationsService.list(userId, limit);
    res.json({ success: true, data: items });
  },

  async unreadCount(req: Request, res: Response): Promise<void> {
    const userId = req.user!.userId;
    const result = await notificationsService.unreadCount(userId);
    res.json({ success: true, data: result });
  },

  async markRead(req: Request<IdParams>, res: Response): Promise<void> {
    const userId = req.user!.userId;
    const result = await notificationsService.markRead(userId, req.params.id);
    res.json({ success: true, data: result });
  },

  async markAllRead(req: Request, res: Response): Promise<void> {
    const userId = req.user!.userId;
    const result = await notificationsService.markAllRead(userId);
    res.json({ success: true, data: result });
  },

  async delete(req: Request<IdParams>, res: Response): Promise<void> {
    const userId = req.user!.userId;
    const result = await notificationsService.delete(userId, req.params.id);
    res.json({ success: true, data: result });
  },
};