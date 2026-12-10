import { AppError } from '../../utils/AppError.js';
import { prisma } from '../../config/database.js';
import { analyticsRepository } from './analytics.repository.js';

function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

/** Returns an array of { date: 'YYYY-MM-DD', count } for the last N days. */
function bucketByDay(
  records: Array<{ date: Date }>,
  days: number,
): Array<{ date: string; count: number }> {
  const today = startOfDay(new Date());
  const buckets = new Map<string, number>();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    buckets.set(d.toISOString().slice(0, 10), 0);
  }
  for (const r of records) {
    const key = startOfDay(r.date).toISOString().slice(0, 10);
    if (buckets.has(key)) {
      buckets.set(key, (buckets.get(key) ?? 0) + 1);
    }
  }
  return Array.from(buckets.entries()).map(([date, count]) => ({ date, count }));
}

export const analyticsService = {
  // ---------- Teacher ----------
  async teacherOverview(instructorId: string) {
    const courses = await analyticsRepository.teacherCourses(instructorId);

    const summaries = await Promise.all(
      courses.map(async (c) => {
        const summary = await analyticsRepository.courseSummary(c.id);
        return {
          id: c.id,
          slug: c.slug,
          title: c.title,
          status: c.status,
          level: c.level,
          publishedAt: c.publishedAt,
          ...summary,
          completionRate:
            summary.enrollments === 0
              ? 0
              : Number(((summary.completed / summary.enrollments) * 100).toFixed(1)),
        };
      }),
    );

    const totals = summaries.reduce(
      (acc, c) => ({
        courses: acc.courses + 1,
        published: acc.published + (c.status === 'PUBLISHED' ? 1 : 0),
        enrollments: acc.enrollments + c.enrollments,
        completed: acc.completed + c.completed,
        ratingSum: acc.ratingSum + c.averageRating * c.reviewCount,
        reviewCount: acc.reviewCount + c.reviewCount,
      }),
      {
        courses: 0,
        published: 0,
        enrollments: 0,
        completed: 0,
        ratingSum: 0,
        reviewCount: 0,
      },
    );

    return {
      courses: summaries,
      totals: {
        courses: totals.courses,
        published: totals.published,
        enrollments: totals.enrollments,
        completed: totals.completed,
        completionRate:
          totals.enrollments === 0
            ? 0
            : Number(((totals.completed / totals.enrollments) * 100).toFixed(1)),
        averageRating:
          totals.reviewCount === 0
            ? 0
            : Number((totals.ratingSum / totals.reviewCount).toFixed(2)),
        reviewCount: totals.reviewCount,
      },
    };
  },

  async teacherCourseDetail(instructorId: string, courseId: string) {
    const course = await prisma.course.findFirst({
      where: { id: courseId, instructorId },
      select: {
        id: true,
        slug: true,
        title: true,
        status: true,
        level: true,
        publishedAt: true,
      },
    });
    if (!course) throw new AppError(404, 'COURSE_NOT_FOUND', 'Course not found');

    const since30 = startOfDay(new Date());
    since30.setDate(since30.getDate() - 29);

    const [summary, enrollments30, modules, recent] = await Promise.all([
      analyticsRepository.courseSummary(courseId),
      analyticsRepository.enrollmentsForCourse(courseId, since30),
      analyticsRepository.lessonCompletion(courseId),
      analyticsRepository.recentEnrollments(courseId, 10),
    ]);

    const enrollmentTrend = bucketByDay(
      enrollments30.map((e) => ({ date: e.enrolledAt })),
      30,
    );

    // Lesson dropoff: for each lesson, how many of the enrolled students completed it
    const totalEnrolled = summary.enrollments;
    const lessonStats = modules.flatMap((m) =>
      m.lessons.map((l) => ({
        id: l.id,
        title: l.title,
        moduleTitle: m.title,
        modulePosition: m.position,
        lessonPosition: l.position,
        completions: l._count.progress,
        completionRate:
          totalEnrolled === 0
            ? 0
            : Number(((l._count.progress / totalEnrolled) * 100).toFixed(1)),
      })),
    );

    return {
      course,
      summary: {
        ...summary,
        completionRate:
          summary.enrollments === 0
            ? 0
            : Number(((summary.completed / summary.enrollments) * 100).toFixed(1)),
      },
      enrollmentTrend,
      lessonStats,
      recentEnrollments: recent.map((e) => ({
        userId: e.user.id,
        fullName: e.user.fullName,
        avatarUrl: e.user.avatarUrl,
        enrolledAt: e.enrolledAt.toISOString(),
        status: e.status,
      })),
    };
  },

  // ---------- Admin ----------
  async adminOverview() {
    const since30 = startOfDay(new Date());
    since30.setDate(since30.getDate() - 29);

    const [
      totals,
      usersByRoleRaw,
      coursesByStatusRaw,
      newUsers,
      enrollments,
      applications,
      topCategories,
    ] = await Promise.all([
      analyticsRepository.platformTotals(),
      analyticsRepository.usersByRole(),
      analyticsRepository.coursesByStatus(),
      analyticsRepository.newUsersSince(since30),
      analyticsRepository.enrollmentsSince(since30),
      analyticsRepository.applicationsSince(since30),
      analyticsRepository.topCategories(5),
    ]);

    const usersByRole = Object.fromEntries(
      usersByRoleRaw.map((r) => [r.role, r._count._all]),
    );
    const coursesByStatus = Object.fromEntries(
      coursesByStatusRaw.map((r) => [r.status, r._count._all]),
    );

    return {
      totals,
      usersByRole,
      coursesByStatus,
      trends: {
        newUsers: bucketByDay(newUsers.map((u) => ({ date: u.createdAt })), 30),
        enrollments: bucketByDay(
          enrollments.map((e) => ({ date: e.enrolledAt })),
          30,
        ),
        applications: bucketByDay(
          applications.map((a) => ({ date: a.appliedAt })),
          30,
        ),
      },
      topCategories: topCategories.map((c) => ({
        id: c.id,
        name: c.name,
        courseCount: c._count.courses,
      })),
    };
  },
};