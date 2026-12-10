import type { Request, Response } from 'express';
import { careerService } from './career.service.js';
import type {
  CompanyProfileInput,
  CreateJobInput,
  UpdateJobInput,
  ListJobsQuery,
  ApplyInput,
  UpdateApplicationStatusInput,
} from './career.schemas.js';

type IdParams = { id: string };

export const careerController = {
  // ---------- Company (owner) ----------
  async getMyCompany(req: Request, res: Response): Promise<void> {
    const company = await careerService.getMyCompany(req.user!.userId);
    res.json({ success: true, data: company });
  },

  async upsertMyCompany(req: Request, res: Response): Promise<void> {
    const input = req.body as CompanyProfileInput;
    const company = await careerService.createOrUpdateMyCompany(req.user!.userId, input);
    res.json({ success: true, data: company });
  },

  // ---------- Public ----------
  async listPublicJobs(req: Request, res: Response): Promise<void> {
    const query = req.query as unknown as ListJobsQuery;
    const result = await careerService.listPublicJobs(query);
    res.json({ success: true, data: result.items, meta: result.meta });
  },

  async getPublicJob(req: Request<IdParams>, res: Response): Promise<void> {
    const job = await careerService.getPublicJob(req.params.id);
    res.json({ success: true, data: job });
  },

  // ---------- Company jobs ----------
  async listMyJobs(req: Request, res: Response): Promise<void> {
    const jobs = await careerService.listMyJobs(req.user!.userId);
    res.json({ success: true, data: jobs });
  },

  async createJob(req: Request, res: Response): Promise<void> {
    const input = req.body as CreateJobInput;
    const job = await careerService.createJob(req.user!.userId, input);
    res.status(201).json({ success: true, data: job });
  },

  async updateJob(req: Request<IdParams>, res: Response): Promise<void> {
    const input = req.body as UpdateJobInput;
    const job = await careerService.updateJob(req.user!.userId, req.params.id, input);
    res.json({ success: true, data: job });
  },

  async closeJob(req: Request<IdParams>, res: Response): Promise<void> {
    const job = await careerService.closeJob(req.user!.userId, req.params.id);
    res.json({ success: true, data: job });
  },

  async deleteJob(req: Request<IdParams>, res: Response): Promise<void> {
    await careerService.deleteJob(req.user!.userId, req.params.id);
    res.status(204).send();
  },

  async listJobApplications(req: Request<IdParams>, res: Response): Promise<void> {
    const apps = await careerService.listJobApplications(req.user!.userId, req.params.id);
    res.json({ success: true, data: apps });
  },

  async updateApplicationStatus(req: Request<IdParams>, res: Response): Promise<void> {
    const input = req.body as UpdateApplicationStatusInput;
    const app = await careerService.updateApplicationStatus(
      req.user!.userId,
      req.params.id,
      input,
    );
    res.json({ success: true, data: app });
  },

  // ---------- Student applications ----------
  async applyToJob(req: Request<IdParams>, res: Response): Promise<void> {
    const input = req.body as ApplyInput;
    const application = await careerService.applyToJob(
      req.user!.userId,
      req.params.id,
      input,
    );
    res.status(201).json({ success: true, data: application });
  },

  async listMyApplications(req: Request, res: Response): Promise<void> {
    const apps = await careerService.listMyApplications(req.user!.userId);
    res.json({ success: true, data: apps });
  },

  async withdrawApplication(req: Request<IdParams>, res: Response): Promise<void> {
    const result = await careerService.withdrawApplication(
      req.user!.userId,
      req.params.id,
    );
    res.json({ success: true, data: result });
  },

  // ---------- Skills ----------
  async listMySkills(req: Request, res: Response): Promise<void> {
    const skills = await careerService.listMySkills(req.user!.userId);
    res.json({ success: true, data: skills });
  },

  async addSkill(req: Request, res: Response): Promise<void> {
    const { skillId } = req.body as { skillId: string };
    const result = await careerService.addSkill(req.user!.userId, skillId);
    res.json({ success: true, data: result });
  },

  async removeSkill(req: Request<IdParams>, res: Response): Promise<void> {
    const result = await careerService.removeSkill(req.user!.userId, req.params.id);
    res.json({ success: true, data: result });
  },

  // ---------- Admin ----------
  async adminListCompanies(req: Request, res: Response): Promise<void> {
    const query = req.query as unknown as {
      page: number;
      limit: number;
      verified?: string;
    };
    const verified =
      query.verified === 'true' ? true : query.verified === 'false' ? false : undefined;
    const result = await careerService.adminListCompanies({
      verified,
      page: query.page,
      limit: query.limit,
    });
    res.json({ success: true, data: result.items, meta: result.meta });
  },

  async adminVerifyCompany(req: Request<IdParams>, res: Response): Promise<void> {
    const result = await careerService.adminVerifyCompany(req.user!.userId, req.params.id);
    res.json({ success: true, data: result });
  },

  async adminRejectCompany(req: Request<IdParams>, res: Response): Promise<void> {
    const { reason } = req.body as { reason: string };
    const result = await careerService.adminRejectCompany(
      req.user!.userId,
      req.params.id,
      reason,
    );
    res.json({ success: true, data: result });
  },
};