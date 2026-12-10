import { prisma } from '../../config/database.js';

const PUBLIC_SELECT = {
  id: true,
  rating: true,
  comment: true,
  createdAt: true,
  updatedAt: true,
  user: {
    select: {
      id: true,
      fullName: true,
      avatarUrl: true,
    },
  },
} as const;

export const reviewsRepository = {
  findMyReview(userId: string, courseId: string) {
    return prisma.review.findUnique({
      where: { userId_courseId: { userId, courseId } },
    });
  },

  findById(reviewId: string) {
    return prisma.review.findUnique({
      where: { id: reviewId },
      include: {
        course: { select: { id: true, title: true, slug: true } },
        user: { select: { id: true, fullName: true } },
      },
    });
  },

  isEnrolled(userId: string, courseId: string) {
    return prisma.enrollment.findUnique({
      where: { userId_courseId: { userId, courseId } },
      select: { status: true },
    });
  },

  async createOrUpdate(
    userId: string,
    courseId: string,
    rating: number,
    comment: string | null,
  ) {
    return prisma.review.upsert({
      where: { userId_courseId: { userId, courseId } },
      update: { rating, comment },
      create: { userId, courseId, rating, comment },
      include: { user: { select: { id: true, fullName: true, avatarUrl: true } } },
    });
  },

  delete(reviewId: string) {
    return prisma.review.delete({ where: { id: reviewId } });
  },

  async listForCourse(courseId: string, skip: number, take: number) {
    const [items, total, aggregate] = await Promise.all([
      prisma.review.findMany({
        where: { courseId },
        orderBy: { createdAt: 'desc' },
        skip,
        take,
        select: PUBLIC_SELECT,
      }),
      prisma.review.count({ where: { courseId } }),
      prisma.review.aggregate({
        where: { courseId },
        _avg: { rating: true },
      }),
    ]);

    return {
      items,
      total,
      average: aggregate._avg.rating ?? 0,
    };
  },

  async recentForCourse(courseId: string, take = 3) {
    return prisma.review.findMany({
      where: { courseId },
      orderBy: { createdAt: 'desc' },
      take,
      select: PUBLIC_SELECT,
    });
  },

  async summaryForCourse(courseId: string) {
    const agg = await prisma.review.aggregate({
      where: { courseId },
      _avg: { rating: true },
      _count: true,
    });
    return {
      averageRating: agg._avg.rating ?? 0,
      reviewCount: agg._count,
    };
  },

  async listAll(opts: { skip: number; take: number; q?: string }) {
    const where = opts.q
      ? {
          OR: [
            { comment: { contains: opts.q, mode: 'insensitive' as const } },
            { user: { fullName: { contains: opts.q, mode: 'insensitive' as const } } },
            { course: { title: { contains: opts.q, mode: 'insensitive' as const } } },
          ],
        }
      : {};

    const [items, total] = await Promise.all([
      prisma.review.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: opts.skip,
        take: opts.take,
        include: {
          user: { select: { id: true, fullName: true, email: true } },
          course: { select: { id: true, title: true, slug: true } },
        },
      }),
      prisma.review.count({ where }),
    ]);

    return { items, total };
  },
};