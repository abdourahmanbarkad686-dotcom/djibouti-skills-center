import { AppError } from '../../utils/AppError.js';
import { learningRepository } from './learning.repository.js';
import { certificateService } from '../certificates/certificate.service.js';
import { prisma } from '../../config/database.js';
import { careerRepository } from '../career/career.repository.js';
import { createNotification } from '../notifications/notifications.service.js';

export const learningService = {
  async getLearnContent(userId: string, courseId: string) {
    const enrollment = await learningRepository.findEnrollmentWithCourse(userId, courseId);
    if (!enrollment) {
      throw new AppError(
        403,
        'NOT_ENROLLED',
        'You must be enrolled in this course to access its lessons',
      );
    }

    const [progressRecords, courseProgress] = await Promise.all([
      learningRepository.getLessonProgress(userId, courseId),
      learningRepository.getCourseProgress(userId, courseId),
    ]);

    const completedLessonIds = progressRecords.map((p) => p.lessonId);
    const completedSet = new Set(completedLessonIds);
        // ---------- Quiz status for this student ----------
    const totalLessonsInCourse = enrollment.course.modules.reduce(
      (sum, m) => sum + m.lessons.length,
      0,
    );
    const lessonsComplete =
      totalLessonsInCourse > 0 && completedLessonIds.length >= totalLessonsInCourse;

    const quizzesRaw = await prisma.quiz.findMany({
      where: { courseId },
      orderBy: { createdAt: 'asc' },
      include: { _count: { select: { questions: true } } },
    });

    const quizAttemptsRaw =
      quizzesRaw.length > 0
        ? await prisma.quizAttempt.findMany({
            where: { userId, quizId: { in: quizzesRaw.map((q) => q.id) } },
            orderBy: { startedAt: 'desc' },
            select: {
              id: true,
              quizId: true,
              score: true,
              passed: true,
              submittedAt: true,
              startedAt: true,
            },
          })
        : [];

    const quizzes = quizzesRaw.map((q) => {
      const attempts = quizAttemptsRaw.filter((a) => a.quizId === q.id);
      const hasPassed = attempts.some((a) => a.passed);
      const attemptsUsed = attempts.length;
      const remainingAttempts = Math.max(0, q.maxAttempts - attemptsUsed);
      const bestScore =
        attempts.length > 0
          ? Math.max(...attempts.map((a) => Number(a.score)))
          : null;
      return {
        id: q.id,
        title: q.title,
        passingScore: q.passingScore,
        maxAttempts: q.maxAttempts,
        questionCount: q._count.questions,
        hasPassed,
        attemptsUsed,
        remainingAttempts,
        bestScore,
        canTake: !hasPassed && remainingAttempts > 0 && lessonsComplete,
      };
    });

    // If the course is completed, surface the certificate so the player
    // can show a "View certificate" button immediately.
    let certificateId: string | null = null;
    let certificateNumber: string | null = null;
    if (enrollment.status === 'COMPLETED') {
      const cert = await prisma.certificate.findFirst({
        where: { userId, courseId },
        select: { id: true, number: true },
      });
      if (cert) {
        certificateId = cert.id;
        certificateNumber = cert.number;
      }
    }

    // Suggest a starting lesson: first incomplete, or last lesson if all done
    let suggestedLessonId: string | null = null;
    for (const mod of enrollment.course.modules) {
      for (const lesson of mod.lessons) {
        if (!completedSet.has(lesson.id)) {
          suggestedLessonId = lesson.id;
          break;
        }
      }
      if (suggestedLessonId) break;
    }
    if (!suggestedLessonId && enrollment.course.modules.length > 0) {
      const lastModule = enrollment.course.modules[enrollment.course.modules.length - 1];
      if (lastModule.lessons.length > 0) {
        suggestedLessonId = lastModule.lessons[lastModule.lessons.length - 1].id;
      }
    }

    return {
      course: {
        id: enrollment.course.id,
        slug: enrollment.course.slug,
        title: enrollment.course.title,
        category: enrollment.course.category.name,
        instructor: enrollment.course.instructor.fullName,
        level: enrollment.course.level,
        language: enrollment.course.language,
      },
      modules: enrollment.course.modules.map((m) => ({
        id: m.id,
        title: m.title,
        position: m.position,
        lessons: m.lessons.map((l) => ({
          id: l.id,
          title: l.title,
          type: l.type,
          contentUrl: l.contentUrl,
          contentText: l.contentText,
          durationSeconds: l.durationSeconds,
          position: l.position,
          isPreview: l.isPreview,
          isCompleted: completedSet.has(l.id),
        })),
      })),
      progress: {
        completedLessons: courseProgress?.completedLessons ?? 0,
        totalLessons: courseProgress?.totalLessons ?? 0,
        percent: courseProgress ? Number(courseProgress.percent) : 0,
        lastLessonId: courseProgress?.lastLessonId ?? null,
        completedLessonIds,
        suggestedLessonId,
      },
            enrollment: {
        id: enrollment.id,
        status: enrollment.status,
        enrolledAt: enrollment.enrolledAt,
        completedAt: enrollment.completedAt,
        certificateId,
        certificateNumber,
      },
      quizzes,
      lessonsComplete,
    };
  },

  async markLessonComplete(userId: string, lessonId: string) {
    const lesson = await learningRepository.findLessonWithCourse(lessonId);
    if (!lesson) {
      throw new AppError(404, 'LESSON_NOT_FOUND', 'Lesson not found');
    }

    const courseId = lesson.module.courseId;

    const enrollment = await learningRepository.findEnrollmentWithCourse(userId, courseId);
    if (!enrollment) {
      throw new AppError(
        403,
        'NOT_ENROLLED',
        'You must be enrolled in this course to complete its lessons',
      );
    }

    // Idempotent — no error if already complete
    await learningRepository.upsertLessonProgress(userId, lessonId);

    const [completed, total] = await Promise.all([
      learningRepository.countCompletedLessons(userId, courseId),
      learningRepository.countLessonsInCourse(courseId),
    ]);

    const updated = await learningRepository.updateCourseProgress(
      userId,
      courseId,
      completed,
      total,
      lessonId,
    );

    // Auto-complete enrollment when everything is done, then issue certificate.
    // NOTE: `maybeIssueCertificate` now also requires all quizzes (if any) to be passed.
    let enrollmentStatus = enrollment.status;
    let certificateId: string | null = null;

    if (total > 0 && completed >= total && enrollment.status !== 'COMPLETED') {
      const cert = await maybeIssueCertificate(userId, courseId);
      if (cert) {
        enrollmentStatus = 'COMPLETED';
        certificateId = cert.id;
      }

      // Auto-derive student skills from the course's skills regardless of quiz status
      try {
        await careerRepository.autoDeriveSkillsFromCourse(userId, courseId);
      } catch (err) {
        console.error('[SKILL DERIVE FAILED]', err);
      }
    } else if (enrollment.status === 'COMPLETED' && completed < total) {
      // Defensive: enrollment was marked complete but progress regressed
      await learningRepository.updateEnrollmentStatus(userId, courseId, 'ACTIVE', null);
      enrollmentStatus = 'ACTIVE';
    } else if (enrollment.status === 'COMPLETED' && completed >= total) {
      // Already completed — fetch existing certificate for the response
      const cert = await prisma.certificate.findFirst({
        where: { userId, courseId },
        select: { id: true },
      });
      certificateId = cert?.id ?? null;
    }

    return {
      completedLessons: updated.completedLessons,
      totalLessons: updated.totalLessons,
      percent: Number(updated.percent),
      lastLessonId: updated.lastLessonId,
      enrollmentStatus,
      certificateId,
    };
  },

  async markLessonIncomplete(userId: string, lessonId: string) {
    const lesson = await learningRepository.findLessonWithCourse(lessonId);
    if (!lesson) {
      throw new AppError(404, 'LESSON_NOT_FOUND', 'Lesson not found');
    }

    const courseId = lesson.module.courseId;

    const enrollment = await learningRepository.findEnrollmentWithCourse(userId, courseId);
    if (!enrollment) {
      throw new AppError(403, 'NOT_ENROLLED', 'You must be enrolled in this course');
    }

    await learningRepository.deleteLessonProgress(userId, lessonId);

    const [completed, total] = await Promise.all([
      learningRepository.countCompletedLessons(userId, courseId),
      learningRepository.countLessonsInCourse(courseId),
    ]);

    const updated = await learningRepository.updateCourseProgress(
      userId,
      courseId,
      completed,
      total,
    );

    // If the enrollment was COMPLETED but is no longer complete, revert to ACTIVE
    let enrollmentStatus = enrollment.status;
    if (enrollment.status === 'COMPLETED' && completed < total) {
      await learningRepository.updateEnrollmentStatus(userId, courseId, 'ACTIVE', null);
      enrollmentStatus = 'ACTIVE';
    }

    return {
      completedLessons: updated.completedLessons,
      totalLessons: updated.totalLessons,
      percent: Number(updated.percent),
      lastLessonId: updated.lastLessonId,
      enrollmentStatus,
    };
  },

  async getProgress(userId: string, courseId: string) {
    const enrollment = await learningRepository.findEnrollmentWithCourse(userId, courseId);
    if (!enrollment) {
      throw new AppError(403, 'NOT_ENROLLED', 'You are not enrolled in this course');
    }

    const [courseProgress, progressRecords] = await Promise.all([
      learningRepository.getCourseProgress(userId, courseId),
      learningRepository.getLessonProgress(userId, courseId),
    ]);

    return {
      completedLessons: courseProgress?.completedLessons ?? 0,
      totalLessons: courseProgress?.totalLessons ?? 0,
      percent: courseProgress ? Number(courseProgress.percent) : 0,
      lastLessonId: courseProgress?.lastLessonId ?? null,
      completedLessonIds: progressRecords.map((p) => p.lessonId),
      enrollmentStatus: enrollment.status,
      completedAt: enrollment.completedAt,
    };
  },
};

/**
 * Issues a certificate if and only if:
 *   1. The student is enrolled
 *   2. All lessons in the course are complete
 *   3. All quizzes in the course (if any exist) have been passed by the student
 *
 * Also flips enrollment to COMPLETED and fires the notification.
 * Idempotent — safe to call multiple times; returns existing cert if already issued.
 *
 * Exported so quiz.service.ts can call it after a passing quiz attempt.
 */
export async function maybeIssueCertificate(
  userId: string,
  courseId: string,
): Promise<{ id: string; number: string } | null> {
  // 1. Enrollment must exist
  const enrollment = await prisma.enrollment.findUnique({
    where: { userId_courseId: { userId, courseId } },
    include: { course: { select: { title: true } } },
  });
  if (!enrollment) return null;

  // 2. All lessons must be complete (progress is row-existence, no `completed` column)
  const [totalLessons, completedLessons] = await Promise.all([
    prisma.lesson.count({ where: { module: { courseId } } }),
    prisma.lessonProgress.count({
      where: { userId, lesson: { module: { courseId } } },
    }),
  ]);
  if (totalLessons === 0 || completedLessons < totalLessons) return null;

  // 3. All quizzes (if any) must be passed
  const quizzes = await prisma.quiz.findMany({
    where: { courseId },
    select: { id: true },
  });
  if (quizzes.length > 0) {
    const passed = await prisma.quizAttempt.findMany({
      where: { userId, quizId: { in: quizzes.map((q) => q.id) }, passed: true },
      select: { quizId: true },
    });
    const passedSet = new Set(passed.map((p) => p.quizId));
    if (!quizzes.every((q) => passedSet.has(q.id))) return null;
  }

  // 4. Mark enrollment COMPLETED if not already
  if (enrollment.status !== 'COMPLETED') {
    await prisma.enrollment.update({
      where: { id: enrollment.id },
      data: { status: 'COMPLETED', completedAt: new Date() },
    });
  }

  // 5. Issue certificate (idempotent) + notify
  try {
    const { certificate } = await certificateService.issueCertificate(userId, courseId);

    createNotification({
      userId,
      type: 'CERTIFICATE_ISSUED',
      title: 'Certificate issued',
      message: `Your certificate ${certificate.number} for "${enrollment.course.title}" is ready.`,
      url: `/certificates/${certificate.id}`,
      data: { certificateId: certificate.id, certificateNumber: certificate.number },
    });

    return { id: certificate.id, number: certificate.number };
  } catch (err) {
    console.error('[CERT ISSUE FAILED]', err);
    return null;
  }
}