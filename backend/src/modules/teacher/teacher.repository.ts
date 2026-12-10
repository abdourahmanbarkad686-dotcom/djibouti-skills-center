import { prisma } from '../../config/database.js';
import type { Prisma } from '@prisma/client';

export const teacherRepository = {
  // ---------- Course ----------
  listOwnCourses(instructorId: string) {
    return prisma.course.findMany({
      where: { instructorId },
      orderBy: { updatedAt: 'desc' },
      include: {
        category: true,
        _count: { select: { enrollments: true, modules: true } },
      },
    });
  },

  findOwnCourse(courseId: string, instructorId: string) {
    return prisma.course.findFirst({
      where: { id: courseId, instructorId },
      include: {
        category: true,
        modules: {
          orderBy: { position: 'asc' },
          include: {
            lessons: { orderBy: { position: 'asc' } },
          },
        },
        skills: { include: { skill: true } },
        _count: { select: { enrollments: true } },
      },
    });
  },

  slugExists(slug: string) {
    return prisma.course.findUnique({ where: { slug } });
  },

  createCourse(data: Prisma.CourseUncheckedCreateInput) {
    return prisma.course.create({
      data,
      include: {
        category: true,
        modules: { include: { lessons: true } },
      },
    });
  },

  updateCourse(courseId: string, data: Prisma.CourseUpdateInput) {
    return prisma.course.update({
      where: { id: courseId },
      data,
      include: {
        category: true,
        modules: {
          orderBy: { position: 'asc' },
          include: { lessons: { orderBy: { position: 'asc' } } },
        },
      },
    });
  },

  deleteCourse(courseId: string) {
    return prisma.course.delete({ where: { id: courseId } });
  },

  categoryExists(categoryId: string) {
    return prisma.category.findUnique({ where: { id: categoryId } });
  },

  // ---------- Module ----------
  findOwnModule(moduleId: string, instructorId: string) {
    return prisma.courseModule.findFirst({
      where: { id: moduleId, course: { instructorId } },
      include: {
        course: { select: { id: true, status: true } },
        lessons: { orderBy: { position: 'asc' } },
      },
    });
  },

  createModule(data: { courseId: string; title: string; position: number }) {
    return prisma.courseModule.create({
      data,
      include: { lessons: true },
    });
  },

  updateModule(moduleId: string, data: Prisma.CourseModuleUpdateInput) {
    return prisma.courseModule.update({
      where: { id: moduleId },
      data,
      include: { lessons: { orderBy: { position: 'asc' } } },
    });
  },

  deleteModule(moduleId: string) {
    return prisma.courseModule.delete({ where: { id: moduleId } });
  },

  // Two-phase reorder: negatives first to avoid unique-constraint conflicts on (courseId, position)
  setModulePositions(updates: { id: string; position: number }[]) {
    return prisma.$transaction(async (tx) => {
      for (let i = 0; i < updates.length; i++) {
        await tx.courseModule.update({
          where: { id: updates[i].id },
          data: { position: -(i + 1000) },
        });
      }
      for (const u of updates) {
        await tx.courseModule.update({
          where: { id: u.id },
          data: { position: u.position },
        });
      }
    });
  },

  // ---------- Lesson ----------
  findOwnLesson(lessonId: string, instructorId: string) {
    return prisma.lesson.findFirst({
      where: {
        id: lessonId,
        module: { course: { instructorId } },
      },
      include: {
        module: {
          select: {
            id: true,
            course: { select: { id: true, status: true } },
          },
        },
      },
    });
  },

  createLesson(data: Prisma.LessonUncheckedCreateInput) {
    return prisma.lesson.create({ data });
  },

  updateLesson(lessonId: string, data: Prisma.LessonUpdateInput) {
    return prisma.lesson.update({ where: { id: lessonId }, data });
  },

  deleteLesson(lessonId: string) {
    return prisma.lesson.delete({ where: { id: lessonId } });
  },

  // Same two-phase pattern for lessons
  setLessonPositions(updates: { id: string; position: number }[]) {
    return prisma.$transaction(async (tx) => {
      for (let i = 0; i < updates.length; i++) {
        await tx.lesson.update({
          where: { id: updates[i].id },
          data: { position: -(i + 1000) },
        });
      }
      for (const u of updates) {
        await tx.lesson.update({
          where: { id: u.id },
          data: { position: u.position },
        });
      }
    });
  },
};