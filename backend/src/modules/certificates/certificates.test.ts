import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../../app.js';
import { prisma } from '../../config/database.js';
import { createUser, createCourse } from '../../test/helpers.js';

const app = createApp();

/**
 * Complete a course so the student earns a certificate.
 * Returns the certificate row for convenience.
 */
async function completeCourseAndGetCertificate(
  studentAccessToken: string,
  studentId: string,
  courseId: string,
  lessonIds: string[],
): Promise<{ number: string; id: string }> {
  // Enroll
  await request(app)
    .post(`/api/v1/courses/${courseId}/enroll`)
    .set('Authorization', `Bearer ${studentAccessToken}`);

  // Complete every lesson
  for (const lessonId of lessonIds) {
    await request(app)
      .post(`/api/v1/lessons/${lessonId}/progress`)
      .set('Authorization', `Bearer ${studentAccessToken}`);
  }

  const cert = await prisma.certificate.findFirst({
    where: { userId: studentId, courseId },
  });
  if (!cert) throw new Error('Certificate was not issued');
  return { number: cert.number, id: cert.id };
}

describe('Certificates — Public verify', () => {
  it('returns valid: true for a real certificate', async () => {
    const teacher = await createUser(app, {
      email: 'teacher1@example.com',
      role: 'TEACHER',
    });
    const student = await createUser(app, {
      email: 'student1@example.com',
      role: 'STUDENT',
    });
    const course = await createCourse(teacher.id, {
      title: 'Verify Course',
      status: 'PUBLISHED',
      withLesson: true,
    });

    const { number } = await completeCourseAndGetCertificate(
      student.accessToken,
      student.id,
      course.id,
      course.lessonIds,
    );

    const res = await request(app).get(`/api/v1/certificates/verify/${number}`);

    expect(res.status).toBe(200);
    expect(res.body.data.valid).toBe(true);
    expect(res.body.data.certificate.number).toBe(number);
    expect(res.body.data.certificate.studentName).toBeDefined();
    expect(res.body.data.certificate.courseTitle).toBe('Verify Course');
  });

  it('returns 404 for an unknown certificate number', async () => {
    const res = await request(app).get(
      '/api/v1/certificates/verify/DJL-2026-999999',
    );

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('CERTIFICATE_NOT_FOUND');
  });

  it('returns valid: false for a revoked certificate', async () => {
    const teacher = await createUser(app, {
      email: 'teacher1@example.com',
      role: 'TEACHER',
    });
    const student = await createUser(app, {
      email: 'student1@example.com',
      role: 'STUDENT',
    });
    const admin = await createUser(app, {
      email: 'admin1@example.com',
      role: 'ADMIN',
    });
    const course = await createCourse(teacher.id, {
      title: 'Revoke Course',
      status: 'PUBLISHED',
      withLesson: true,
    });

    const { number, id: certId } = await completeCourseAndGetCertificate(
      student.accessToken,
      student.id,
      course.id,
      course.lessonIds,
    );

    // Revoke
    await request(app)
      .post(`/api/v1/admin/certificates/${certId}/revoke`)
      .set('Authorization', `Bearer ${admin.accessToken}`);

    const res = await request(app).get(`/api/v1/certificates/verify/${number}`);

    expect(res.status).toBe(200);
    expect(res.body.data.valid).toBe(false);
    expect(res.body.data.reason).toBe('revoked');
  });
});

describe('Certificates — Owner access', () => {
  it('owner can view their own certificate', async () => {
    const teacher = await createUser(app, {
      email: 'teacher1@example.com',
      role: 'TEACHER',
    });
    const student = await createUser(app, {
      email: 'student1@example.com',
      role: 'STUDENT',
    });
    const course = await createCourse(teacher.id, {
      title: 'Owner View',
      status: 'PUBLISHED',
      withLesson: true,
    });

    const { id } = await completeCourseAndGetCertificate(
      student.accessToken,
      student.id,
      course.id,
      course.lessonIds,
    );

    const res = await request(app)
      .get(`/api/v1/certificates/${id}`)
      .set('Authorization', `Bearer ${student.accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.student.email).toBe('student1@example.com');
    expect(res.body.data.course.title).toBe('Owner View');
  });

  it('non-owner is blocked (403)', async () => {
    const teacher = await createUser(app, {
      email: 'teacher1@example.com',
      role: 'TEACHER',
    });
    const student = await createUser(app, {
      email: 'student1@example.com',
      role: 'STUDENT',
    });
    const other = await createUser(app, {
      email: 'other@example.com',
      role: 'STUDENT',
    });
    const course = await createCourse(teacher.id, {
      title: 'Access Test',
      status: 'PUBLISHED',
      withLesson: true,
    });

    const { id } = await completeCourseAndGetCertificate(
      student.accessToken,
      student.id,
      course.id,
      course.lessonIds,
    );

    const res = await request(app)
      .get(`/api/v1/certificates/${id}`)
      .set('Authorization', `Bearer ${other.accessToken}`);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('AUTH_FORBIDDEN');
  });

  it('admin can view any certificate', async () => {
    const teacher = await createUser(app, {
      email: 'teacher1@example.com',
      role: 'TEACHER',
    });
    const student = await createUser(app, {
      email: 'student1@example.com',
      role: 'STUDENT',
    });
    const admin = await createUser(app, {
      email: 'admin1@example.com',
      role: 'ADMIN',
    });
    const course = await createCourse(teacher.id, {
      title: 'Admin View',
      status: 'PUBLISHED',
      withLesson: true,
    });

    const { id } = await completeCourseAndGetCertificate(
      student.accessToken,
      student.id,
      course.id,
      course.lessonIds,
    );

    const res = await request(app)
      .get(`/api/v1/certificates/${id}`)
      .set('Authorization', `Bearer ${admin.accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.student.email).toBe('student1@example.com');
  });
});