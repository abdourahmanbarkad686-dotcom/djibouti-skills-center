import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../../app.js';
import { prisma } from '../../config/database.js';
import { createUser, createCourse } from '../../test/helpers.js';

const app = createApp();

describe('Enrollment — Enroll', () => {
  it('enrolled student gets 201 + auto-created course_progress', async () => {
    const teacher = await createUser(app, {
      email: 'teacher1@example.com',
      role: 'TEACHER',
    });
    const student = await createUser(app, {
      email: 'student1@example.com',
      role: 'STUDENT',
    });
    const course = await createCourse(teacher.id, {
      title: 'Enrollable Course',
      status: 'PUBLISHED',
      withLesson: true,
    });

    const res = await request(app)
      .post(`/api/v1/courses/${course.id}/enroll`)
      .set('Authorization', `Bearer ${student.accessToken}`);

    expect(res.status).toBe(201);
    expect(res.body.data.enrolled).toBe(true);

    const enrollment = await prisma.enrollment.findUnique({
      where: { userId_courseId: { userId: student.id, courseId: course.id } },
    });
    expect(enrollment?.status).toBe('ACTIVE');

    const progress = await prisma.courseProgress.findUnique({
      where: { userId_courseId: { userId: student.id, courseId: course.id } },
    });
    expect(progress?.totalLessons).toBe(2);
    expect(progress?.completedLessons).toBe(0);
    expect(Number(progress?.percent)).toBe(0);
  });

  it('rejects duplicate enrollment (409)', async () => {
    const teacher = await createUser(app, {
      email: 'teacher1@example.com',
      role: 'TEACHER',
    });
    const student = await createUser(app, {
      email: 'student1@example.com',
      role: 'STUDENT',
    });
    const course = await createCourse(teacher.id, {
      title: 'Enrollable',
      status: 'PUBLISHED',
      withLesson: true,
    });

    await request(app)
      .post(`/api/v1/courses/${course.id}/enroll`)
      .set('Authorization', `Bearer ${student.accessToken}`);

    const res = await request(app)
      .post(`/api/v1/courses/${course.id}/enroll`)
      .set('Authorization', `Bearer ${student.accessToken}`);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('ENROLLMENT_EXISTS');
  });

  it('teacher cannot enroll (403)', async () => {
    const teacher = await createUser(app, {
      email: 'teacher1@example.com',
      role: 'TEACHER',
    });
    const course = await createCourse(teacher.id, {
      title: 'Enrollable',
      status: 'PUBLISHED',
    });

    const res = await request(app)
      .post(`/api/v1/courses/${course.id}/enroll`)
      .set('Authorization', `Bearer ${teacher.accessToken}`);

    expect(res.status).toBe(403);
  });

  it('unauthenticated request is rejected (401)', async () => {
    const teacher = await createUser(app, {
      email: 'teacher1@example.com',
      role: 'TEACHER',
    });
    const course = await createCourse(teacher.id, {
      title: 'Enrollable',
      status: 'PUBLISHED',
    });

    const res = await request(app).post(`/api/v1/courses/${course.id}/enroll`);
    expect(res.status).toBe(401);
  });
});

describe('Enrollment — My Courses', () => {
  it('lists enrolled courses with progress', async () => {
    const teacher = await createUser(app, {
      email: 'teacher1@example.com',
      role: 'TEACHER',
    });
    const student = await createUser(app, {
      email: 'student1@example.com',
      role: 'STUDENT',
    });
    const course = await createCourse(teacher.id, {
      title: 'My Course',
      status: 'PUBLISHED',
      withLesson: true,
    });

    await request(app)
      .post(`/api/v1/courses/${course.id}/enroll`)
      .set('Authorization', `Bearer ${student.accessToken}`);

    const res = await request(app)
      .get('/api/v1/student/courses')
      .set('Authorization', `Bearer ${student.accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].title).toBe('My Course');
    expect(res.body.data[0].progress.percent).toBe(0);
  });

  it('unenroll removes enrollment and all progress', async () => {
    const teacher = await createUser(app, {
      email: 'teacher1@example.com',
      role: 'TEACHER',
    });
    const student = await createUser(app, {
      email: 'student1@example.com',
      role: 'STUDENT',
    });
    const course = await createCourse(teacher.id, {
      title: 'Unenrollable',
      status: 'PUBLISHED',
      withLesson: true,
    });

    // Enroll
    await request(app)
      .post(`/api/v1/courses/${course.id}/enroll`)
      .set('Authorization', `Bearer ${student.accessToken}`);

    // Unenroll
    const res = await request(app)
      .delete(`/api/v1/courses/${course.id}/enroll`)
      .set('Authorization', `Bearer ${student.accessToken}`);

    expect(res.status).toBe(204);

    // Verify DB is clean
    const enrollment = await prisma.enrollment.findUnique({
      where: { userId_courseId: { userId: student.id, courseId: course.id } },
    });
    expect(enrollment).toBeNull();

    const progress = await prisma.courseProgress.findUnique({
      where: { userId_courseId: { userId: student.id, courseId: course.id } },
    });
    expect(progress).toBeNull();
  });
});

describe('Learning — Access control', () => {
  it('non-enrolled student cannot access learn content (403)', async () => {
    const teacher = await createUser(app, {
      email: 'teacher1@example.com',
      role: 'TEACHER',
    });
    const student = await createUser(app, {
      email: 'outsider@example.com',
      role: 'STUDENT',
    });
    const course = await createCourse(teacher.id, {
      title: 'Locked Course',
      status: 'PUBLISHED',
      withLesson: true,
    });

    const res = await request(app)
      .get(`/api/v1/courses/${course.id}/learn`)
      .set('Authorization', `Bearer ${student.accessToken}`);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('NOT_ENROLLED');
  });

  it('enrolled student can access learn content', async () => {
    const teacher = await createUser(app, {
      email: 'teacher1@example.com',
      role: 'TEACHER',
    });
    const student = await createUser(app, {
      email: 'learner@example.com',
      role: 'STUDENT',
    });
    const course = await createCourse(teacher.id, {
      title: 'Open Course',
      status: 'PUBLISHED',
      withLesson: true,
    });

    await request(app)
      .post(`/api/v1/courses/${course.id}/enroll`)
      .set('Authorization', `Bearer ${student.accessToken}`);

    const res = await request(app)
      .get(`/api/v1/courses/${course.id}/learn`)
      .set('Authorization', `Bearer ${student.accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.course.title).toBe('Open Course');
    expect(res.body.data.modules).toHaveLength(1);
    expect(res.body.data.progress.totalLessons).toBe(2);
  });
});

describe('Learning — Progress tracking', () => {
  it('marking a lesson complete updates progress', async () => {
    const teacher = await createUser(app, {
      email: 'teacher1@example.com',
      role: 'TEACHER',
    });
    const student = await createUser(app, {
      email: 'student1@example.com',
      role: 'STUDENT',
    });
    const course = await createCourse(teacher.id, {
      title: 'Progress Course',
      status: 'PUBLISHED',
      withLesson: true,
    });

    await request(app)
      .post(`/api/v1/courses/${course.id}/enroll`)
      .set('Authorization', `Bearer ${student.accessToken}`);

    const res = await request(app)
      .post(`/api/v1/lessons/${course.lessonIds[0]}/progress`)
      .set('Authorization', `Bearer ${student.accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.completedLessons).toBe(1);
    expect(res.body.data.totalLessons).toBe(2);
    expect(res.body.data.percent).toBe(50);
  });

  it('completing all lessons flips enrollment to COMPLETED + issues certificate', async () => {
    const teacher = await createUser(app, {
      email: 'teacher1@example.com',
      role: 'TEACHER',
    });
    const student = await createUser(app, {
      email: 'completer@example.com',
      role: 'STUDENT',
    });
    const course = await createCourse(teacher.id, {
      title: 'Completion Course',
      status: 'PUBLISHED',
      withLesson: true,
    });

    await request(app)
      .post(`/api/v1/courses/${course.id}/enroll`)
      .set('Authorization', `Bearer ${student.accessToken}`);

    // Mark each lesson complete
    for (const lessonId of course.lessonIds) {
      const res = await request(app)
        .post(`/api/v1/lessons/${lessonId}/progress`)
        .set('Authorization', `Bearer ${student.accessToken}`);
      expect(res.status).toBe(200);
    }

    // Enrollment must be COMPLETED
    const enrollment = await prisma.enrollment.findUnique({
      where: { userId_courseId: { userId: student.id, courseId: course.id } },
    });
    expect(enrollment?.status).toBe('COMPLETED');
    expect(enrollment?.completedAt).not.toBeNull();

    // Certificate must exist
    const certificate = await prisma.certificate.findFirst({
      where: { userId: student.id, courseId: course.id },
    });
    expect(certificate).not.toBeNull();
    expect(certificate?.number).toMatch(/^DJL-\d{4}-\d{6}$/);
    expect(certificate?.status).toBe('VALID');
  });
});