import { prisma } from '../../config/database.js';

export const learningRepository = {
  findEnrollmentWithCourse(userId: string, courseId: string) {
    return prisma.enrollment.findUnique({
      where: { userId_courseId: { userId, courseId } },
      include: {
        course: {
          include: {
            modules: {
              orderBy: { position: 'asc' },
              include: {
                lessons: { orderBy: { position: 'asc' } },
              },
            },
            instructor: { select: { id: true, fullName: true } },
            category: true,
          },
        },
      },
    });
  },

  getLessonProgress(userId: string, courseId: string) {
    return prisma.lessonProgress.findMany({
      where: {
        userId,
        lesson: { module: { courseId } },
      },
      select: { lessonId: true, completedAt: true },
    });
  },

  getCourseProgress(userId: string, courseId: string) {
    return prisma.courseProgress.findUnique({
      where: { userId_courseId: { userId, courseId } },
    });
  },

  upsertLessonProgress(userId: string, lessonId: string) {
    return prisma.lessonProgress.upsert({
      where: { userId_lessonId: { userId, lessonId } },
      update: {},
      create: { userId, lessonId },
    });
  },

  deleteLessonProgress(userId: string, lessonId: string) {
    return prisma.lessonProgress.deleteMany({
      where: { userId, lessonId },
    });
  },

  countLessonsInCourse(courseId: string) {
    return prisma.lesson.count({
      where: { module: { courseId } },
    });
  },

  countCompletedLessons(userId: string, courseId: string) {
    return prisma.lessonProgress.count({
      where: {
        userId,
        lesson: { module: { courseId } },
      },
    });
  },

  updateCourseProgress(
    userId: string,
    courseId: string,
    completedLessons: number,
    totalLessons: number,
    lastLessonId?: string,
  ) {
    const percent = totalLessons === 0 ? 0 : (completedLessons / totalLessons) * 100;
    return prisma.courseProgress.upsert({
      where: { userId_courseId: { userId, courseId } },
      update: {
        completedLessons,
        totalLessons,
        percent,
        ...(lastLessonId !== undefined ? { lastLessonId } : {}),
      },
      create: {
        userId,
        courseId,
        completedLessons,
        totalLessons,
        percent,
        lastLessonId: lastLessonId ?? null,
      },
    });
  },

  updateEnrollmentStatus(
    userId: string,
    courseId: string,
    status: 'ACTIVE' | 'COMPLETED' | 'DROPPED',
    completedAt: Date | null,
  ) {
    return prisma.enrollment.update({
      where: { userId_courseId: { userId, courseId } },
      data: { status, completedAt },
    });
  },

  findLessonWithCourse(lessonId: string) {
    return prisma.lesson.findUnique({
      where: { id: lessonId },
      include: {
        module: {
          select: {
            id: true,
            courseId: true,
          },
        },
      },
    });
  },
};