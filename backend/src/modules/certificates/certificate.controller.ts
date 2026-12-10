import type { Request, Response } from 'express';
import { certificateService } from './certificate.service.js';
import type { ListCertificatesQuery } from './certificate.schemas.js';

type IdParams = { id: string };
type NumberParams = { number: string };

export const certificateController = {
  async listMine(req: Request, res: Response): Promise<void> {
    const userId = req.user!.userId;
    const items = await certificateService.listForUser(userId);
    res.json({ success: true, data: items });
  },

  async getById(req: Request<IdParams>, res: Response): Promise<void> {
    const userId = req.user!.userId;
    const role = req.user!.role;
    const cert = await certificateService.getById(req.params.id, userId, role);
    res.json({ success: true, data: cert });
  },

  async verify(req: Request<NumberParams>, res: Response): Promise<void> {
    const result = await certificateService.verify(req.params.number);
    res.json({ success: true, data: result });
  },

  async adminList(req: Request, res: Response): Promise<void> {
    const query = req.query as unknown as ListCertificatesQuery;
    const result = await certificateService.listAll(query);
    res.json({ success: true, data: result.items, meta: result.meta });
  },

  async adminRevoke(req: Request<IdParams>, res: Response): Promise<void> {
    const adminId = req.user!.userId;
    const result = await certificateService.revoke(adminId, req.params.id);
    res.json({ success: true, data: result });
  },
};