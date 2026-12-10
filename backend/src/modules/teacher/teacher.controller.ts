import type { Request, Response } from 'express';
import { teacherService } from './teacher.service.js';
import type {
  CreateCourseInput,
  UpdateCourseInput,
  CreateModuleInput,
  UpdateModuleInput,
  CreateLessonInput,
  UpdateLessonInput,
  ReorderModulesInput,
  ReorderLessonsInput,
} from './teacher.schemas.js';

type IdParams = { id: string };
type CourseIdParams = { courseId: string };
type ModuleIdParams = { moduleId: string };

export const teacherController = {
  // ---------- Course ----------
  async listCourses(req: Request, res: Response): Promise<void> {
    const instructorId = req.user!.userId;
    const courses = await teacherService.listCourses(instructorId);
    res.json({ success: true, data: courses });
  },

  async getCourse(req: Request<IdParams>, res: Response): Promise<void> {
    const instructorId = req.user!.userId;
    const course = await teacherService.getCourse(req.params.id, instructorId);
    res.json({ success: true, data: course });
  },

  async createCourse(req: Request, res: Response): Promise<void> {
    const instructorId = req.user!.userId;
    const input = req.body as CreateCourseInput;
    const course = await teacherService.createCourse(instructorId, input);
    res.status(201).json({ success: true, data: course });
  },

  async updateCourse(req: Request<IdParams>, res: Response): Promise<void> {
    const instructorId = req.user!.userId;
    const input = req.body as UpdateCourseInput;
    const course = await teacherService.updateCourse(req.params.id, instructorId, input);
    res.json({ success: true, data: course });
  },

  async deleteCourse(req: Request<IdParams>, res: Response): Promise<void> {
    const instructorId = req.user!.userId;
    await teacherService.deleteCourse(req.params.id, instructorId);
    res.status(204).send();
  },

  async submitCourse(req: Request<IdParams>, res: Response): Promise<void> {
    const instructorId = req.user!.userId;
    const course = await teacherService.submitCourse(req.params.id, instructorId);
    res.json({ success: true, data: course });
  },

  // ---------- Module ----------
  async createModule(req: Request<CourseIdParams>, res: Response): Promise<void> {
    const instructorId = req.user!.userId;
    const input = req.body as CreateModuleInput;
    const module = await teacherService.createModule(
      req.params.courseId,
      instructorId,
      input,
    );
    res.status(201).json({ success: true, data: module });
  },

  async updateModule(req: Request<IdParams>, res: Response): Promise<void> {
    const instructorId = req.user!.userId;
    const input = req.body as UpdateModuleInput;
    const module = await teacherService.updateModule(req.params.id, instructorId, input);
    res.json({ success: true, data: module });
  },

  async deleteModule(req: Request<IdParams>, res: Response): Promise<void> {
    const instructorId = req.user!.userId;
    await teacherService.deleteModule(req.params.id, instructorId);
    res.status(204).send();
  },

  async reorderModules(req: Request<CourseIdParams>, res: Response): Promise<void> {
    const instructorId = req.user!.userId;
    const input = req.body as ReorderModulesInput;
    const result = await teacherService.reorderModules(
      req.params.courseId,
      instructorId,
      input.moduleIds,
    );
    res.json({ success: true, data: result });
  },

  // ---------- Lesson ----------
  async createLesson(req: Request<ModuleIdParams>, res: Response): Promise<void> {
    const instructorId = req.user!.userId;
    const input = req.body as CreateLessonInput;
    const lesson = await teacherService.createLesson(
      req.params.moduleId,
      instructorId,
      input,
    );
    res.status(201).json({ success: true, data: lesson });
  },

  async updateLesson(req: Request<IdParams>, res: Response): Promise<void> {
    const instructorId = req.user!.userId;
    const input = req.body as UpdateLessonInput;
    const lesson = await teacherService.updateLesson(req.params.id, instructorId, input);
    res.json({ success: true, data: lesson });
  },

  async deleteLesson(req: Request<IdParams>, res: Response): Promise<void> {
    const instructorId = req.user!.userId;
    await teacherService.deleteLesson(req.params.id, instructorId);
    res.status(204).send();
  },

  async reorderLessons(req: Request<ModuleIdParams>, res: Response): Promise<void> {
    const instructorId = req.user!.userId;
    const input = req.body as ReorderLessonsInput;
    const result = await teacherService.reorderLessons(
      req.params.moduleId,
      instructorId,
      input.lessonIds,
    );
    res.json({ success: true, data: result });
  },
};