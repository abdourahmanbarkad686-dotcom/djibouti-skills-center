import { AppError } from '../../utils/AppError.js';
import { writeAudit } from '../../utils/audit.js';
import { reviewsRepository } from './reviews.repository.js';

export const reviewsService = {
  async listForCourse(courseId: string, opts: { page: number; limit: number }) {
    const skip = (opts.page - 1) * opts.limit;
    const { items, total, average } = await reviewsRepository.listForCourse(
      courseId,
      skip,
      opts.limit,
    );

    return {
      items: items.map((r) => ({
        id: r.id,
        rating: r.rating,
        comment: r.comment,
        createdAt: r.createdAt.toISOString(),
        updatedAt: r.updatedAt.toISOString(),
        user: r.user,
      })),
      meta: {
        page: opts.page,
        limit: opts.limit,
        total,
        totalPages: Math.ceil(total / opts.limit),
      },
      averageRating: Number(average.toFixed(2)),
    };
  },

  async createOrUpdate(userId: string, courseId: string, rating: number, comment?: string) {
    const enrollment = await reviewsRepository.isEnrolled(userId, courseId);
    if (!enrollment) {
      throw new AppError(
        403,
        'NOT_ENROLLED',
        'You must be enrolled in this course to review it',
      );
    }

    const review = await reviewsRepository.createOrUpdate(
      userId,
      courseId,
      rating,
      comment ?? null,
    );

    return {
      id: review.id,
      rating: review.rating,
      comment: review.comment,
      createdAt: review.createdAt.toISOString(),
      user: review.user,
    };
  },

  async deleteOwn(userId: string, reviewId: string) {
    const review = await reviewsRepository.findById(reviewId);
    if (!review) throw new AppError(404, 'REVIEW_NOT_FOUND', 'Review not found');
    if (review.user.id !== userId) {
      throw new AppError(403, 'AUTH_FORBIDDEN', 'You can only delete your own review');
    }
    await reviewsRepository.delete(reviewId);
    return { deleted: true };
  },

  async adminList(opts: { page: number; limit: number; q?: string }) {
    const skip = (opts.page - 1) * opts.limit;
    const { items, total } = await reviewsRepository.listAll({
      skip,
      take: opts.limit,
      q: opts.q,
    });

    return {
      items: items.map((r) => ({
        id: r.id,
        rating: r.rating,
        comment: r.comment,
        createdAt: r.createdAt.toISOString(),
        user: r.user,
        course: r.course,
      })),
      meta: {
        page: opts.page,
        limit: opts.limit,
        total,
        totalPages: Math.ceil(total / opts.limit),
      },
    };
  },

  async adminDelete(adminId: string, reviewId: string) {
    const review = await reviewsRepository.findById(reviewId);
    if (!review) throw new AppError(404, 'REVIEW_NOT_FOUND', 'Review not found');

    await reviewsRepository.delete(reviewId);

    await writeAudit({
      actorId: adminId,
      action: 'REVIEW_DELETED',
      targetType: 'REVIEW',
      targetId: reviewId,
      metadata: {
        courseId: review.course.id,
        courseTitle: review.course.title,
        reviewerName: review.user.fullName,
        rating: review.rating,
        comment: review.comment?.slice(0, 200) ?? null,
      },
    });

    return { deleted: true };
  },
};