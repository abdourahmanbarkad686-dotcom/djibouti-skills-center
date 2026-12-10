import { prisma } from '../../config/database.js';
import { AppError } from '../../utils/AppError.js';
import { courseRepository, type CourseListItem } from './course.repository.js';
import type { ListCoursesQuery } from './course.schemas.js';
import { reviewsRepository } from '../reviews/reviews.repository.js';

function toListItem(course: CourseListItem) {
  return {
    id: course.id,
    slug: course.slug,
    title: course.title,
    description: course.description,
    thumbnailUrl: course.thumbnailUrl,
    level: course.level,
    language: course.language,
    publishedAt: course.publishedAt,
    category: {
      id: course.category.id,
      name: course.category.name,
      slug: course.category.slug,
    },
    instructor: course.instructor,
    enrollmentCount: course._count.enrollments,
    moduleCount: course._count.modules,
  };
}

export const courseService = {
   async list(query: ListCoursesQuery) {
    const skip = (query.page - 1) * query.limit;

    const { items, total, reviewStats } = await courseRepository.listPublished({
      q: query.q,
      categorySlug: query.category,
      level: query.level,
      language: query.language,
      skip,
      take: query.limit,
      sort: query.sort,
    });

    return {
      items: items.map((c) => ({
        ...toListItem(c),
        averageRating: Number((reviewStats.get(c.id)?.average ?? 0).toFixed(2)),
        reviewCount: reviewStats.get(c.id)?.count ?? 0,
      })),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  },

    async getBySlug(slug: string, viewerId?: string) {
    const course = await courseRepository.findBySlug(slug);
    if (!course || course.status !== 'PUBLISHED') {
      throw new AppError(404, 'COURSE_NOT_FOUND', 'Course not found');
    }

    let isEnrolled = false;
    let myReview: { rating: number; comment: string | null } | null = null;
    if (viewerId) {
      const enrollment = await courseRepository.findEnrollment(viewerId, course.id);
      isEnrolled = enrollment !== null;

      const review = await reviewsRepository.findMyReview(viewerId, course.id);
      if (review) {
        myReview = { rating: review.rating, comment: review.comment };
      }
    }

    const [summary, recent] = await Promise.all([
      reviewsRepository.summaryForCourse(course.id),
      reviewsRepository.recentForCourse(course.id, 3),
    ]);

    return {
      id: course.id,
      slug: course.slug,
      title: course.title,
      description: course.description,
      thumbnailUrl: course.thumbnailUrl,
      level: course.level,
      language: course.language,
      publishedAt: course.publishedAt,
      category: {
        id: course.category.id,
        name: course.category.name,
        slug: course.category.slug,
      },
      instructor: course.instructor,
      skills: course.skills.map((cs) => cs.skill),
      modules: course.modules.map((m) => ({
        id: m.id,
        title: m.title,
        position: m.position,
        lessons: m.lessons,
      })),
      enrollmentCount: course._count.enrollments,
      isEnrolled,
      averageRating: Number(summary.averageRating.toFixed(2)),
      reviewCount: summary.reviewCount,
      recentReviews: recent.map((r) => ({
        id: r.id,
        rating: r.rating,
        comment: r.comment,
        createdAt: r.createdAt.toISOString(),
        user: r.user,
      })),
      myReview,
    };
  },

  async enroll(userId: string, courseId: string) {
    const course = await prisma.course.findUnique({ where: { id: courseId } });
    if (!course || course.status !== 'PUBLISHED') {
      throw new AppError(404, 'COURSE_NOT_FOUND', 'Course not found');
    }

    const existing = await courseRepository.findEnrollment(userId, courseId);
    if (existing) {
      throw new AppError(409, 'ENROLLMENT_EXISTS', 'You are already enrolled in this course');
    }

    await courseRepository.createEnrollment(userId, courseId);

    const totalLessons = await courseRepository.countLessonsForCourse(courseId);

    await prisma.courseProgress.create({
      data: {
        userId,
        courseId,
        totalLessons,
        completedLessons: 0,
        percent: 0,
      },
    });

    return { enrolled: true, courseId, courseSlug: course.slug };
  },

  async unenroll(userId: string, courseId: string) {
    const existing = await courseRepository.findEnrollment(userId, courseId);
    if (!existing) {
      throw new AppError(404, 'ENROLLMENT_NOT_FOUND', 'You are not enrolled in this course');
    }

    await prisma.$transaction([
      prisma.courseProgress.deleteMany({ where: { userId, courseId } }),
      prisma.lessonProgress.deleteMany({
        where: { userId, lesson: { module: { courseId } } },
      }),
      prisma.enrollment.delete({
        where: { userId_courseId: { userId, courseId } },
      }),
    ]);

    return { unenrolled: true };
  },

  async myCourses(userId: string) {
    const enrollments = await courseRepository.listUserEnrollments(userId);

    const courseIds = enrollments.map((e) => e.courseId);
    const progresses =
      courseIds.length > 0
        ? await prisma.courseProgress.findMany({
            where: { userId, courseId: { in: courseIds } },
          })
        : [];

    const progressMap = new Map(
      progresses.map((p) => [
        p.courseId,
        {
          percent: Number(p.percent),
          completedLessons: p.completedLessons,
          totalLessons: p.totalLessons,
          lastLessonId: p.lastLessonId,
        },
      ]),
    );

    return enrollments.map((e) => ({
      id: e.course.id,
      slug: e.course.slug,
      title: e.course.title,
      thumbnailUrl: e.course.thumbnailUrl,
      level: e.course.level,
      language: e.course.language,
      category: {
        id: e.course.category.id,
        name: e.course.category.name,
        slug: e.course.category.slug,
      },
      instructor: e.course.instructor,
      enrolledAt: e.enrolledAt,
      status: e.status,
      completedAt: e.completedAt,
      progress: progressMap.get(e.courseId) ?? {
        percent: 0,
        completedLessons: 0,
        totalLessons: 0,
        lastLessonId: null,
      },
    }));
  },
};