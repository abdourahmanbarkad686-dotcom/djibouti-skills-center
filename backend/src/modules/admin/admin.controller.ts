import type { Request, Response } from 'express';
import { adminService } from './admin.service.js';
import type {
  ListCoursesQuery,
  ListUsersQuery,
  RejectCourseInput,
  UpdateUserStatusInput,
  CreateCategoryInput,
  UpdateCategoryInput,
  CreateSkillInput,
  UpdateSkillInput,
  ListAuditLogsQuery,
} from './admin.schemas.js';

type IdParams = { id: string };

export const adminController = {
  // ---------- Dashboard ----------
  async dashboard(_req: Request, res: Response): Promise<void> {
    const data = await adminService.getDashboard();
    res.json({ success: true, data });
  },

  // ---------- Courses ----------
  async listCourses(req: Request, res: Response): Promise<void> {
    const query = req.query as unknown as ListCoursesQuery;
    const data = await adminService.listCourses(query);
    res.json({ success: true, data: data.items, meta: data.meta });
  },

  async listPendingCourses(req: Request, res: Response): Promise<void> {
    const query = req.query as unknown as ListCoursesQuery;
    const data = await adminService.listCourses({
      ...query,
      status: 'PENDING_REVIEW',
    });
    res.json({ success: true, data: data.items, meta: data.meta });
  },

  // NEW — full course detail for review
  async getCourse(req: Request<IdParams>, res: Response): Promise<void> {
    const course = await adminService.getCourseForReview(req.params.id);
    res.json({ success: true, data: course });
  },

  async approveCourse(req: Request<IdParams>, res: Response): Promise<void> {
    const adminId = req.user!.userId;
    const course = await adminService.approveCourse(adminId, req.params.id);
    res.json({ success: true, data: course });
  },

  async rejectCourse(req: Request<IdParams>, res: Response): Promise<void> {
    const adminId = req.user!.userId;
    const input = req.body as RejectCourseInput;
    const course = await adminService.rejectCourse(adminId, req.params.id, input.reason);
    res.json({ success: true, data: course });
  },

  // ---------- Users ----------
  async listUsers(req: Request, res: Response): Promise<void> {
    const query = req.query as unknown as ListUsersQuery;
    const data = await adminService.listUsers(query);
    res.json({ success: true, data: data.items, meta: data.meta });
  },

  async updateUserStatus(req: Request<IdParams>, res: Response): Promise<void> {
    const adminId = req.user!.userId;
    const input = req.body as UpdateUserStatusInput;
    const user = await adminService.updateUserStatus(adminId, req.params.id, input.status);
    res.json({ success: true, data: user });
  },

  // ---------- Categories ----------
  async listCategories(_req: Request, res: Response): Promise<void> {
    const items = await adminService.listCategories();
    res.json({ success: true, data: items });
  },

  async createCategory(req: Request, res: Response): Promise<void> {
    const adminId = req.user!.userId;
    const input = req.body as CreateCategoryInput;
    const category = await adminService.createCategory(adminId, input);
    res.status(201).json({ success: true, data: category });
  },

  async updateCategory(req: Request<IdParams>, res: Response): Promise<void> {
    const adminId = req.user!.userId;
    const input = req.body as UpdateCategoryInput;
    const category = await adminService.updateCategory(adminId, req.params.id, input);
    res.json({ success: true, data: category });
  },

  async deleteCategory(req: Request<IdParams>, res: Response): Promise<void> {
    const adminId = req.user!.userId;
    await adminService.deleteCategory(adminId, req.params.id);
    res.status(204).send();
  },

  // ---------- Skills ----------
  async listSkills(_req: Request, res: Response): Promise<void> {
    const items = await adminService.listSkills();
    res.json({ success: true, data: items });
  },

  async createSkill(req: Request, res: Response): Promise<void> {
    const adminId = req.user!.userId;
    const input = req.body as CreateSkillInput;
    const skill = await adminService.createSkill(adminId, input);
    res.status(201).json({ success: true, data: skill });
  },

  async updateSkill(req: Request<IdParams>, res: Response): Promise<void> {
    const adminId = req.user!.userId;
    const input = req.body as UpdateSkillInput;
    const skill = await adminService.updateSkill(adminId, req.params.id, input);
    res.json({ success: true, data: skill });
  },

  async deleteSkill(req: Request<IdParams>, res: Response): Promise<void> {
    const adminId = req.user!.userId;
    await adminService.deleteSkill(adminId, req.params.id);
    res.status(204).send();
  },

  // ---------- Audit ----------
  async listAuditLogs(req: Request, res: Response): Promise<void> {
    const query = req.query as unknown as ListAuditLogsQuery;
    const data = await adminService.listAuditLogs(query);
    res.json({ success: true, data: data.items, meta: data.meta });
  },
};