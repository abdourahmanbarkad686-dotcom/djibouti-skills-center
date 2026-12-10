import { PrismaClient } from '@prisma/client';
import { afterAll, afterEach, beforeEach } from 'vitest';

const prisma = new PrismaClient();

/**
 * Wipe all data between tests.
 * Order matters — Restrict FKs need manual ordering:
 *   certificate → course, user
 *   audit_log → user
 *   quizAnswer → question, questionOption
 */
async function wipe() {
  await prisma.$transaction([
    // Quiz chain
    prisma.quizAnswer.deleteMany(),
    prisma.quizAttempt.deleteMany(),
    prisma.questionOption.deleteMany(),
    prisma.question.deleteMany(),
    prisma.quiz.deleteMany(),

    // Progress
    prisma.lessonProgress.deleteMany(),
    prisma.courseProgress.deleteMany(),
    prisma.enrollment.deleteMany(),

    // Content
    prisma.lessonResource.deleteMany(),
    prisma.lesson.deleteMany(),
    prisma.courseModule.deleteMany(),
    prisma.courseSkill.deleteMany(),

    // Certificates (Restrict on course + user)
    prisma.certificateVerification.deleteMany(),
    prisma.certificate.deleteMany(),

    // Other course-related
    prisma.review.deleteMany(),
    prisma.studentSkill.deleteMany(),

    // Career
    prisma.application.deleteMany(),
    prisma.job.deleteMany(),
    prisma.company.deleteMany(),

    // Audit + system (Restrict on user for auditLog)
    prisma.auditLog.deleteMany(),
    prisma.notification.deleteMany(),
    prisma.mediaFile.deleteMany(),

    // Courses (now safe)
    prisma.course.deleteMany(),

    // Taxonomy
    prisma.skill.deleteMany(),
    prisma.category.deleteMany(),

    // Profiles + tokens + users
    prisma.studentProfile.deleteMany(),
    prisma.teacherProfile.deleteMany(),
    prisma.refreshToken.deleteMany(),
    prisma.user.deleteMany(),
  ]);
}

beforeEach(wipe);
afterEach(wipe);   // ← NEW: keep DB clean between tests too
afterAll(async () => {
  await wipe();     // ← NEW: leave DB empty on test-suite exit
  await prisma.$disconnect();
});