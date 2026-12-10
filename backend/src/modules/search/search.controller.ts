import type { Request, Response } from 'express';
import { searchService } from './search.service.js';

export const searchController = {
  async search(req: Request, res: Response): Promise<void> {
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    const result = await searchService.search(q);
    res.json({ success: true, data: result });
  },
};