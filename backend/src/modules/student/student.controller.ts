import type { Request, Response } from 'express';
import { courseController } from '../courses/course.controller.js';
import { studentService } from './student.service.js';
import type { UpdateProfileInput } from './student.schemas.js';

export const studentController = {
  myCourses: courseController.myCourses.bind(courseController),

  async getProfile(req: Request, res: Response): Promise<void> {
    const userId = req.user!.userId;
    const data = await studentService.getProfile(userId);
    res.json({ success: true, data });
  },

  async updateProfile(req: Request, res: Response): Promise<void> {
    const userId = req.user!.userId;
    const input = req.body as UpdateProfileInput;
    const data = await studentService.updateProfile(userId, input);
    res.json({ success: true, data });
  },
};