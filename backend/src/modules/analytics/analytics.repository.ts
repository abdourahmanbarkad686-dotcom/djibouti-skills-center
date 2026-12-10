import { prisma } from '../../config/database.js';

export const analyticsRepository = {
  // ---------- Teacher ----------
  teacherCourses(instructorId: string) {
    return prisma.course.findMany({
      where: { instructorId },
      orderBy: { updatedAt: 'desc' },
      select: {
        id: true,
        slug: true,
        title: true,
        status: true,
        publishedAt: true,
        level: true,
      },
    });
  },

  async courseSummary(courseId: string) {
    const [enrollments, completed, ratingAgg, reviewCount] = await Promise.all([
      prisma.enrollment.count({ where: { courseId } }),
      prisma.enrollment.count({ where: { courseId, status: 'COMPLETED' } }),
      prisma.review.aggregate({
        where: { courseId },
        _avg: { rating: true },
      }),
      prisma.review.count({ where: { courseId } }),
    ]);

    return {
      enrollments,
      completed,
      averageRating: ratingAgg._avg.rating ?? 0,
      reviewCount,
    };
  },

  enrollmentsForCourse(courseId: string, since: Date) {
    return prisma.enrollment.findMany({
      where: { courseId, enrolledAt: { gte: since } },
      select: { enrolledAt: true },
    });
  },

  async lessonCompletion(courseId: string) {
    const modules = await prisma.courseModule.findMany({
      where: { courseId },
      orderBy: { position: 'asc' },
      include: {
        lessons: {
          orderBy: { position: 'asc' },
          select: {
            id: true,
            title: true,
            position: true,
            _count: { select: { progress: true } },
          },
        },
      },
    });

    return modules;
  },

  recentEnrollments(courseId: string, limit: number) {
    return prisma.enrollment.findMany({
      where: { courseId },
      orderBy: { enrolledAt: 'desc' },
      take: limit,
      include: {
        user: { select: { id: true, fullName: true, avatarUrl: true } },
      },
    });
  },

  // ---------- Admin ----------
  usersByRole() {
    return prisma.user.groupBy({
      by: ['role'],
      _count: { _all: true },
    });
  },

  coursesByStatus() {
    return prisma.course.groupBy({
      by: ['status'],
      _count: { _all: true },
    });
  },

  newUsersSince(since: Date) {
    return prisma.user.findMany({
      where: { createdAt: { gte: since } },
      select: { createdAt: true },
    });
  },

  enrollmentsSince(since: Date) {
    return prisma.enrollment.findMany({
      where: { enrolledAt: { gte: since } },
      select: { enrolledAt: true },
    });
  },

  applicationsSince(since: Date) {
    return prisma.application.findMany({
      where: { appliedAt: { gte: since } },
      select: { appliedAt: true },
    });
  },

  topCategories(limit: number) {
    return prisma.category.findMany({
      orderBy: { courses: { _count: 'desc' } },
      take: limit,
      include: { _count: { select: { courses: true } } },
    });
  },

  async platformTotals() {
    const [users, courses, enrollments, certificates, jobs, applications] =
      await Promise.all([
        prisma.user.count(),
        prisma.course.count({ where: { status: 'PUBLISHED' } }),
        prisma.enrollment.count(),
        prisma.certificate.count({ where: { status: 'VALID' } }),
        prisma.job.count({ where: { status: 'PUBLISHED' } }),
        prisma.application.count(),
      ]);
    return { users, courses, enrollments, certificates, jobs, applications };
  },
};