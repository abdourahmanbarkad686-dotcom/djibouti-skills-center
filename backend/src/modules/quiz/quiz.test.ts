import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../../app.js';
import { prisma } from '../../config/database.js';
import { createUser, createCourse } from '../../test/helpers.js';

const app = createApp();

/**
 * Builds the full fixture needed to test a quiz submission:
 *   - 1 teacher (owns the course)
 *   - 1 student (enrolled)
 *   - 1 PUBLISHED course with 2 lessons
 *   - 1 quiz (maxAttempts configurable)
 *   - 1 question with 2 options (1 correct, 1 wrong)
 * Returns all IDs the tests need.
 */
async function setupQuizCourse(opts?: { maxAttempts?: number }) {
  const teacher = await createUser(app, {
    email: 'quiz-teacher@example.com',
    role: 'TEACHER',
  });
  const student = await createUser(app, {
    email: 'quiz-student@example.com',
    role: 'STUDENT',
  });
  const course = await createCourse(teacher.id, {
    title: 'Quiz Test Course',
    status: 'PUBLISHED',
    withLesson: true,
  });

  await request(app)
    .post(`/api/v1/courses/${course.id}/enroll`)
    .set('Authorization', `Bearer ${student.accessToken}`);

  const quizRes = await request(app)
    .post(`/api/v1/courses/${course.id}/quizzes`)
    .set('Authorization', `Bearer ${teacher.accessToken}`)
    .send({
      title: 'Final Quiz',
      passingScore: 70,
      maxAttempts: opts?.maxAttempts ?? 3,
    });
  const quizId: string = quizRes.body.data.id;

  const qRes = await request(app)
    .post(`/api/v1/teacher/quizzes/${quizId}/questions`)
    .set('Authorization', `Bearer ${teacher.accessToken}`)
    .send({ text: 'What is 2+2?' });
  const questionId: string = qRes.body.data.id;

  const correctOptRes = await request(app)
    .post(`/api/v1/teacher/questions/${questionId}/options`)
    .set('Authorization', `Bearer ${teacher.accessToken}`)
    .send({ text: '4', isCorrect: true });
  const correctOptionId: string = correctOptRes.body.data.id;

  const wrongOptRes = await request(app)
    .post(`/api/v1/teacher/questions/${questionId}/options`)
    .set('Authorization', `Bearer ${teacher.accessToken}`)
    .send({ text: '5', isCorrect: false });
  const wrongOptionId: string = wrongOptRes.body.data.id;

  const lessons = await prisma.lesson.findMany({
    where: { module: { courseId: course.id } },
    select: { id: true },
  });

  return {
    teacher,
    student,
    course,
    quizId,
    questionId,
    correctOptionId,
    wrongOptionId,
    lessons,
  };
}

async function completeAllLessons(lessonIds: string[], accessToken: string) {
  for (const id of lessonIds) {
    await request(app)
      .post(`/api/v1/lessons/${id}/progress`)
      .set('Authorization', `Bearer ${accessToken}`);
  }
}

// ============================================================================
// Teacher CRUD
// ============================================================================

describe('Quiz — teacher CRUD', () => {
  it('creates a quiz on own course (201)', async () => {
    const teacher = await createUser(app, { email: 'qc1@example.com', role: 'TEACHER' });
    const course = await createCourse(teacher.id, { title: 'C', status: 'PUBLISHED' });

    const res = await request(app)
      .post(`/api/v1/courses/${course.id}/quizzes`)
      .set('Authorization', `Bearer ${teacher.accessToken}`)
      .send({ title: 'My Quiz', passingScore: 70, maxAttempts: 2 });

    expect(res.status).toBe(201);
    expect(res.body.data.title).toBe('My Quiz');
    expect(res.body.data.passingScore).toBe(70);
    expect(res.body.data.maxAttempts).toBe(2);
    expect(res.body.data.courseId).toBe(course.id);
  });

  it("cannot create a quiz on another teacher's course (403)", async () => {
    const owner = await createUser(app, { email: 'qc2a@example.com', role: 'TEACHER' });
    const intruder = await createUser(app, { email: 'qc2b@example.com', role: 'TEACHER' });
    const course = await createCourse(owner.id, { title: 'C', status: 'PUBLISHED' });

    const res = await request(app)
      .post(`/api/v1/courses/${course.id}/quizzes`)
      .set('Authorization', `Bearer ${intruder.accessToken}`)
      .send({ title: 'Hack', passingScore: 70, maxAttempts: 2 });

    expect(res.status).toBe(403);
  });

  it('adds a question and its options (201)', async () => {
    const teacher = await createUser(app, { email: 'qc3@example.com', role: 'TEACHER' });
    const course = await createCourse(teacher.id, { title: 'C', status: 'PUBLISHED' });
    const quizRes = await request(app)
      .post(`/api/v1/courses/${course.id}/quizzes`)
      .set('Authorization', `Bearer ${teacher.accessToken}`)
            .send({ title: 'Quiz', passingScore: 70, maxAttempts: 1 });
    const quizId = quizRes.body.data.id;

    const qRes = await request(app)
      .post(`/api/v1/teacher/quizzes/${quizId}/questions`)
      .set('Authorization', `Bearer ${teacher.accessToken}`)
      .send({ text: 'Some question' });
    expect(qRes.status).toBe(201);
    const questionId = qRes.body.data.id;

    const opt1 = await request(app)
      .post(`/api/v1/teacher/questions/${questionId}/options`)
      .set('Authorization', `Bearer ${teacher.accessToken}`)
      .send({ text: 'A', isCorrect: true });
    expect(opt1.status).toBe(201);
    expect(opt1.body.data.isCorrect).toBe(true);

    const opt2 = await request(app)
      .post(`/api/v1/teacher/questions/${questionId}/options`)
      .set('Authorization', `Bearer ${teacher.accessToken}`)
      .send({ text: 'B', isCorrect: false });
    expect(opt2.status).toBe(201);
    expect(opt2.body.data.isCorrect).toBe(false);
  });
});

// ============================================================================
// Access control
// ============================================================================

describe('Quiz — student access control', () => {
  it('cannot take quiz before completing all lessons (403)', async () => {
    const { student, quizId } = await setupQuizCourse();

    const res = await request(app)
      .get(`/api/v1/quizzes/${quizId}/take`)
      .set('Authorization', `Bearer ${student.accessToken}`);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('LESSONS_INCOMPLETE');
  });

  it('unenrolled student cannot take quiz (403)', async () => {
    const teacher = await createUser(app, { email: 'qa1@example.com', role: 'TEACHER' });
    const outsider = await createUser(app, { email: 'qa2@example.com', role: 'STUDENT' });
    const course = await createCourse(teacher.id, {
      title: 'C',
      status: 'PUBLISHED',
      withLesson: true,
    });
    const quizRes = await request(app)
      .post(`/api/v1/courses/${course.id}/quizzes`)
      .set('Authorization', `Bearer ${teacher.accessToken}`)
            .send({ title: 'Quiz', passingScore: 70, maxAttempts: 1 });
    const quizId = quizRes.body.data.id;

    const res = await request(app)
      .get(`/api/v1/quizzes/${quizId}/take`)
      .set('Authorization', `Bearer ${outsider.accessToken}`);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('NOT_ENROLLED');
  });
});

// ============================================================================
// Submit & scoring
// ============================================================================

describe('Quiz — submit & scoring', () => {
  it('passing attempt returns score 100, passed=true, certificate', async () => {
    const { student, quizId, questionId, correctOptionId, lessons } = await setupQuizCourse();
    await completeAllLessons(lessons.map((l) => l.id), student.accessToken);

    const res = await request(app)
      .post(`/api/v1/quizzes/${quizId}/attempts`)
      .set('Authorization', `Bearer ${student.accessToken}`)
      .send({ answers: [{ questionId, optionId: correctOptionId }] });

    expect(res.status).toBe(201);
    expect(res.body.data.attempt.score).toBe(100);
    expect(res.body.data.attempt.passed).toBe(true);
    expect(res.body.data.certificate).toBeTruthy();
    expect(res.body.data.certificate.id).toBeTruthy();
    expect(res.body.data.certificate.number).toBeTruthy();
  });

  it('failing attempt returns score 0, passed=false, no certificate', async () => {
    const { student, quizId, questionId, wrongOptionId, lessons } = await setupQuizCourse();
    await completeAllLessons(lessons.map((l) => l.id), student.accessToken);

    const res = await request(app)
      .post(`/api/v1/quizzes/${quizId}/attempts`)
      .set('Authorization', `Bearer ${student.accessToken}`)
      .send({ answers: [{ questionId, optionId: wrongOptionId }] });

    expect(res.status).toBe(201);
    expect(res.body.data.attempt.score).toBe(0);
    expect(res.body.data.attempt.passed).toBe(false);
    expect(res.body.data.certificate).toBeNull();
  });

  it('cannot retake a quiz after passing (400)', async () => {
    const { student, quizId, questionId, correctOptionId, lessons } = await setupQuizCourse();
    await completeAllLessons(lessons.map((l) => l.id), student.accessToken);

    await request(app)
      .post(`/api/v1/quizzes/${quizId}/attempts`)
      .set('Authorization', `Bearer ${student.accessToken}`)
      .send({ answers: [{ questionId, optionId: correctOptionId }] });

    const second = await request(app)
      .post(`/api/v1/quizzes/${quizId}/attempts`)
      .set('Authorization', `Bearer ${student.accessToken}`)
      .send({ answers: [{ questionId, optionId: correctOptionId }] });

    expect(second.status).toBe(400);
    expect(second.body.error.code).toBe('ALREADY_PASSED');
  });

  it('cannot exceed maxAttempts (403)', async () => {
    const { student, quizId, questionId, wrongOptionId, lessons } = await setupQuizCourse({
      maxAttempts: 2,
    });
    await completeAllLessons(lessons.map((l) => l.id), student.accessToken);

    // Two failing attempts
    for (let i = 0; i < 2; i++) {
      const r = await request(app)
        .post(`/api/v1/quizzes/${quizId}/attempts`)
        .set('Authorization', `Bearer ${student.accessToken}`)
        .send({ answers: [{ questionId, optionId: wrongOptionId }] });
      expect(r.status).toBe(201);
    }

    // Third attempt should be rejected
    const third = await request(app)
      .post(`/api/v1/quizzes/${quizId}/attempts`)
      .set('Authorization', `Bearer ${student.accessToken}`)
      .send({ answers: [{ questionId, optionId: wrongOptionId }] });

    expect(third.status).toBe(403);
    expect(third.body.error.code).toBe('NO_ATTEMPTS');
  });
});

// ============================================================================
// Certificate gating
// ============================================================================

describe('Quiz — certificate gating', () => {
  it('completing all lessons does NOT issue certificate when quiz exists and is unpassed', async () => {
    const { student, course, lessons } = await setupQuizCourse();
    await completeAllLessons(lessons.map((l) => l.id), student.accessToken);

    const enrollment = await prisma.enrollment.findUnique({
      where: { userId_courseId: { userId: student.id, courseId: course.id } },
    });
    expect(enrollment?.status).toBe('ACTIVE');

    const cert = await prisma.certificate.findFirst({
      where: { userId: student.id, courseId: course.id },
    });
    expect(cert).toBeNull();
  });

  it('completing lessons + passing quiz DOES issue certificate', async () => {
    const { student, course, quizId, questionId, correctOptionId, lessons } =
      await setupQuizCourse();
    await completeAllLessons(lessons.map((l) => l.id), student.accessToken);

    // Before quiz pass: no cert, enrollment still ACTIVE
    let cert = await prisma.certificate.findFirst({
      where: { userId: student.id, courseId: course.id },
    });
    expect(cert).toBeNull();

    // Pass the quiz
    await request(app)
      .post(`/api/v1/quizzes/${quizId}/attempts`)
      .set('Authorization', `Bearer ${student.accessToken}`)
      .send({ answers: [{ questionId, optionId: correctOptionId }] });

    // After pass: cert issued, enrollment COMPLETED
    cert = await prisma.certificate.findFirst({
      where: { userId: student.id, courseId: course.id },
    });
    expect(cert).not.toBeNull();

    const enrollment = await prisma.enrollment.findUnique({
      where: { userId_courseId: { userId: student.id, courseId: course.id } },
    });
    expect(enrollment?.status).toBe('COMPLETED');
  });
});