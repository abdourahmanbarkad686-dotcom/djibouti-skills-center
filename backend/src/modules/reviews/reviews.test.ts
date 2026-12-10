import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../../app.js';
import { prisma } from '../../config/database.js';
import { createUser, createCourse } from '../../test/helpers.js';

const app = createApp();

/** Enroll a student in a course (helper to keep tests readable). */
async function enrollStudent(
  studentAccessToken: string,
  courseId: string,
): Promise<void> {
  const res = await request(app)
    .post(`/api/v1/courses/${courseId}/enroll`)
    .set('Authorization', `Bearer ${studentAccessToken}`);
  if (res.status !== 201) {
    throw new Error(`Enroll failed: ${res.status} ${JSON.stringify(res.body)}`);
  }
}

describe('Reviews — Create', () => {
  it('enrolled student can create a review', async () => {
    const teacher = await createUser(app, {
      email: 'teacher1@example.com',
      role: 'TEACHER',
    });
    const student = await createUser(app, {
      email: 'student1@example.com',
      role: 'STUDENT',
    });
    const course = await createCourse(teacher.id, {
      title: 'Reviewable',
      status: 'PUBLISHED',
      withLesson: true,
    });
    await enrollStudent(student.accessToken, course.id);

    const res = await request(app)
      .post(`/api/v1/courses/${course.id}/reviews`)
      .set('Authorization', `Bearer ${student.accessToken}`)
      .send({ rating: 5, comment: 'Excellent course!' });

    expect(res.status).toBe(201);
    expect(res.body.data.rating).toBe(5);
    expect(res.body.data.comment).toBe('Excellent course!');
    expect(res.body.data.user.fullName).toBeDefined();
  });

  it('non-enrolled student cannot review (403)', async () => {
    const teacher = await createUser(app, {
      email: 'teacher1@example.com',
      role: 'TEACHER',
    });
    const student = await createUser(app, {
      email: 'outsider@example.com',
      role: 'STUDENT',
    });
    const course = await createCourse(teacher.id, {
      title: 'Locked',
      status: 'PUBLISHED',
      withLesson: true,
    });

    const res = await request(app)
      .post(`/api/v1/courses/${course.id}/reviews`)
      .set('Authorization', `Bearer ${student.accessToken}`)
      .send({ rating: 5, comment: 'Should not work' });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('NOT_ENROLLED');
  });

  it('rejects rating outside 1-5 (400)', async () => {
    const teacher = await createUser(app, {
      email: 'teacher1@example.com',
      role: 'TEACHER',
    });
    const student = await createUser(app, {
      email: 'student1@example.com',
      role: 'STUDENT',
    });
    const course = await createCourse(teacher.id, {
      title: 'Rating Test',
      status: 'PUBLISHED',
      withLesson: true,
    });
    await enrollStudent(student.accessToken, course.id);

    const zero = await request(app)
      .post(`/api/v1/courses/${course.id}/reviews`)
      .set('Authorization', `Bearer ${student.accessToken}`)
      .send({ rating: 0 });
    expect(zero.status).toBe(400);
    expect(zero.body.error.code).toBe('VALIDATION_ERROR');

    const six = await request(app)
      .post(`/api/v1/courses/${course.id}/reviews`)
      .set('Authorization', `Bearer ${student.accessToken}`)
      .send({ rating: 6 });
    expect(six.status).toBe(400);
    expect(six.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('second review from same user overwrites the first', async () => {
    const teacher = await createUser(app, {
      email: 'teacher1@example.com',
      role: 'TEACHER',
    });
    const student = await createUser(app, {
      email: 'student1@example.com',
      role: 'STUDENT',
    });
    const course = await createCourse(teacher.id, {
      title: 'Overwrite Test',
      status: 'PUBLISHED',
      withLesson: true,
    });
    await enrollStudent(student.accessToken, course.id);

    const first = await request(app)
      .post(`/api/v1/courses/${course.id}/reviews`)
      .set('Authorization', `Bearer ${student.accessToken}`)
      .send({ rating: 5, comment: 'Original' });

    const second = await request(app)
      .post(`/api/v1/courses/${course.id}/reviews`)
      .set('Authorization', `Bearer ${student.accessToken}`)
      .send({ rating: 3, comment: 'Updated' });

    // Same review id — it was overwritten, not duplicated
    expect(second.body.data.id).toBe(first.body.data.id);
    expect(second.body.data.rating).toBe(3);
    expect(second.body.data.comment).toBe('Updated');

    // Only one review in DB
    const count = await prisma.review.count({ where: { courseId: course.id } });
    expect(count).toBe(1);
  });
});

describe('Reviews — List', () => {
  it('public list returns correct average across multiple reviews', async () => {
    const teacher = await createUser(app, {
      email: 'teacher1@example.com',
      role: 'TEACHER',
    });
    const studentA = await createUser(app, {
      email: 'studenta@example.com',
      role: 'STUDENT',
    });
    const studentB = await createUser(app, {
      email: 'studentb@example.com',
      role: 'STUDENT',
    });
    const course = await createCourse(teacher.id, {
      title: 'Average Test',
      status: 'PUBLISHED',
      withLesson: true,
    });
    await enrollStudent(studentA.accessToken, course.id);
    await enrollStudent(studentB.accessToken, course.id);

    await request(app)
      .post(`/api/v1/courses/${course.id}/reviews`)
      .set('Authorization', `Bearer ${studentA.accessToken}`)
      .send({ rating: 5 });

    await request(app)
      .post(`/api/v1/courses/${course.id}/reviews`)
      .set('Authorization', `Bearer ${studentB.accessToken}`)
      .send({ rating: 3 });

    const res = await request(app).get(`/api/v1/courses/${course.id}/reviews`);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.averageRating).toBe(4); // (5 + 3) / 2
    expect(res.body.meta.total).toBe(2);
  });

  it('course detail reflects rating + review count', async () => {
    const teacher = await createUser(app, {
      email: 'teacher1@example.com',
      role: 'TEACHER',
    });
    const student = await createUser(app, {
      email: 'student1@example.com',
      role: 'STUDENT',
    });
    const course = await createCourse(teacher.id, {
      title: 'Detail Test',
      slug: 'detail-test',
      status: 'PUBLISHED',
      withLesson: true,
    });
    await enrollStudent(student.accessToken, course.id);

    await request(app)
      .post(`/api/v1/courses/${course.id}/reviews`)
      .set('Authorization', `Bearer ${student.accessToken}`)
      .send({ rating: 4, comment: 'Good course' });

    const res = await request(app).get(`/api/v1/courses/${course.slug}`);
    expect(res.status).toBe(200);
    expect(res.body.data.averageRating).toBe(4);
    expect(res.body.data.reviewCount).toBe(1);
    expect(res.body.data.recentReviews).toHaveLength(1);
  });
});

describe('Reviews — Delete', () => {
  it('student can delete own review', async () => {
    const teacher = await createUser(app, {
      email: 'teacher1@example.com',
      role: 'TEACHER',
    });
    const student = await createUser(app, {
      email: 'student1@example.com',
      role: 'STUDENT',
    });
    const course = await createCourse(teacher.id, {
      title: 'Delete Test',
      status: 'PUBLISHED',
      withLesson: true,
    });
    await enrollStudent(student.accessToken, course.id);

    const reviewRes = await request(app)
      .post(`/api/v1/courses/${course.id}/reviews`)
      .set('Authorization', `Bearer ${student.accessToken}`)
      .send({ rating: 5 });

    const deleteRes = await request(app)
      .delete(`/api/v1/reviews/${reviewRes.body.data.id}`)
      .set('Authorization', `Bearer ${student.accessToken}`);

    expect(deleteRes.status).toBe(204);

    const count = await prisma.review.count({ where: { courseId: course.id } });
    expect(count).toBe(0);
  });

  it('student cannot delete another student’s review (403)', async () => {
    const teacher = await createUser(app, {
      email: 'teacher1@example.com',
      role: 'TEACHER',
    });
    const studentA = await createUser(app, {
      email: 'studenta@example.com',
      role: 'STUDENT',
    });
    const studentB = await createUser(app, {
      email: 'studentb@example.com',
      role: 'STUDENT',
    });
    const course = await createCourse(teacher.id, {
      title: 'Cross-Delete',
      status: 'PUBLISHED',
      withLesson: true,
    });
    await enrollStudent(studentA.accessToken, course.id);
    await enrollStudent(studentB.accessToken, course.id);

    const reviewRes = await request(app)
      .post(`/api/v1/courses/${course.id}/reviews`)
      .set('Authorization', `Bearer ${studentA.accessToken}`)
      .send({ rating: 5 });

    const deleteRes = await request(app)
      .delete(`/api/v1/reviews/${reviewRes.body.data.id}`)
      .set('Authorization', `Bearer ${studentB.accessToken}`);

    expect(deleteRes.status).toBe(403);
    expect(deleteRes.body.error.code).toBe('AUTH_FORBIDDEN');
  });

  it('admin can delete any review + writes audit log', async () => {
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
      title: 'Admin Delete',
      status: 'PUBLISHED',
      withLesson: true,
    });
    await enrollStudent(student.accessToken, course.id);

    const reviewRes = await request(app)
      .post(`/api/v1/courses/${course.id}/reviews`)
      .set('Authorization', `Bearer ${student.accessToken}`)
      .send({ rating: 1, comment: 'Bad review' });

    const deleteRes = await request(app)
      .delete(`/api/v1/admin/reviews/${reviewRes.body.data.id}`)
      .set('Authorization', `Bearer ${admin.accessToken}`);

    expect(deleteRes.status).toBe(204);

    const audit = await prisma.auditLog.findFirst({
      where: { action: 'REVIEW_DELETED', targetId: reviewRes.body.data.id },
    });
    expect(audit).not.toBeNull();
    expect(audit?.actorId).toBe(admin.id);
  });
});