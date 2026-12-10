import { prisma } from '../../config/database.js';
import type { Prisma, CourseLevel } from '@prisma/client';

const listInclude = {
  category: true,
  instructor: { select: { id: true, fullName: true, avatarUrl: true } },
  _count: { select: { enrollments: true, modules: true } },
} satisfies Prisma.CourseInclude;

export type CourseListItem = Prisma.CourseGetPayload<{ include: typeof listInclude }>;

interface ListPublishedParams {
  q?: string;
  categorySlug?: string;
  level?: CourseLevel;
  language?: string;
  skip: number;
  take: number;
  sort: 'newest' | 'popular' | 'title';
}

export const courseRepository = {
    async listPublished(params: ListPublishedParams): Promise<{
    items: CourseListItem[];
    total: number;
    reviewStats: Map<string, { average: number; count: number }>;
  }> {
    const where: Prisma.CourseWhereInput = { status: 'PUBLISHED' };

    if (params.q) {
      where.OR = [
        { title: { contains: params.q, mode: 'insensitive' } },
        { description: { contains: params.q, mode: 'insensitive' } },
      ];
    }
    if (params.categorySlug) {
      where.category = { slug: params.categorySlug };
    }
    if (params.level) where.level = params.level;
    if (params.language) where.language = params.language;

    const orderBy: Prisma.CourseOrderByWithRelationInput =
      params.sort === 'title'
        ? { title: 'asc' }
        : params.sort === 'popular'
          ? { enrollments: { _count: 'desc' } }
          : { publishedAt: 'desc' };

    const [items, total] = await Promise.all([
      prisma.course.findMany({
        where,
        orderBy,
        skip: params.skip,
        take: params.take,
        include: listInclude,
      }),
      prisma.course.count({ where }),
    ]);

    // Batch-load review stats for the current page
    const reviewStats = new Map<string, { average: number; count: number }>();
    if (items.length > 0) {
      const courseIds = items.map((c) => c.id);
      const agg = await prisma.review.groupBy({
        by: ['courseId'],
        where: { courseId: { in: courseIds } },
        _avg: { rating: true },
        _count: { _all: true },
      });
      for (const r of agg) {
        reviewStats.set(r.courseId, {
          average: r._avg.rating ?? 0,
          count: r._count._all,
        });
      }
    }

    return { items, total, reviewStats };
  },

  findBySlug(slug: string) {
    return prisma.course.findUnique({
      where: { slug },
      include: {
        category: true,
        instructor: { select: { id: true, fullName: true, avatarUrl: true } },
        modules: {
          orderBy: { position: 'asc' },
          include: {
            lessons: {
              orderBy: { position: 'asc' },
              select: {
                id: true,
                title: true,
                type: true,
                durationSeconds: true,
                isPreview: true,
                position: true,
              },
            },
          },
        },
        skills: { include: { skill: true } },
        _count: { select: { enrollments: true } },
      },
    });
  },

  findEnrollment(userId: string, courseId: string) {
    return prisma.enrollment.findUnique({
      where: { userId_courseId: { userId, courseId } },
    });
  },

  createEnrollment(userId: string, courseId: string) {
    return prisma.enrollment.create({
      data: { userId, courseId, status: 'ACTIVE' },
    });
  },

  deleteEnrollment(userId: string, courseId: string) {
    return prisma.enrollment.delete({
      where: { userId_courseId: { userId, courseId } },
    });
  },

  listUserEnrollments(userId: string) {
    return prisma.enrollment.findMany({
      where: { userId },
      orderBy: { enrolledAt: 'desc' },
      include: {
        course: {
          include: {
            category: true,
            instructor: { select: { id: true, fullName: true } },
          },
        },
      },
    });
  },

  countLessonsForCourse(courseId: string) {
    return prisma.lesson.count({ where: { module: { courseId } } });
  },
};