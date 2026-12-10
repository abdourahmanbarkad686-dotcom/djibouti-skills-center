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
    // TODO (Phase 9): require quiz pass too.
    let enrollmentStatus = enrollment.status;
    let certificateId: string | null = null;

    if (total > 0 && completed >= total && enrollment.status !== 'COMPLETED') {
      await learningRepository.updateEnrollmentStatus(
        userId,
        courseId,
        'COMPLETED',
        new Date(),
      );
      enrollmentStatus = 'COMPLETED';

            // Issue certificate (idempotent — returns existing if already issued)
            try {
        const { certificate } = await certificateService.issueCertificate(
          userId,
          courseId,
        );
        certificateId = certificate.id;

        createNotification({
          userId,
          type: 'CERTIFICATE_ISSUED',
          title: 'Certificate issued',
          message: `Your certificate ${certificate.number} for "${enrollment.course.title}" is ready.`,
          url: `/certificates/${certificate.id}`,
          data: { certificateId: certificate.id, certificateNumber: certificate.number },
        });
      } catch (err) {
        console.error('[CERT ISSUE FAILED]', err);
      }

      // Auto-derive student skills from the course's skills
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