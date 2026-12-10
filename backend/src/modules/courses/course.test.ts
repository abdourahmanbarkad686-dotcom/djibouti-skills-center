import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../../app.js';

import {
  createUser,
  createCategory,
  createCourse,
} from '../../test/helpers.js';

const app = createApp();

describe('Courses — Create', () => {
  it('teacher can create a course that starts as DRAFT', async () => {
    const teacher = await createUser(app, {
      email: 'teacher1@example.com',
      role: 'TEACHER',
    });
    const category = await createCategory('Web Dev');

    const res = await request(app)
      .post('/api/v1/teacher/courses')
      .set('Authorization', `Bearer ${teacher.accessToken}`)
      .send({
        title: 'Test Course',
        description:
          'A valid description long enough to pass the minimum validation rule.',
        categoryId: category.id,
        level: 'BEGINNER',
        language: 'en',
      });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('DRAFT');
    expect(res.body.data.slug).toBe('test-course');
    expect(res.body.data.instructorId).toBe(teacher.id);
  });

  it('student cannot create a course (403)', async () => {
    const student = await createUser(app, {
      email: 'student1@example.com',
      role: 'STUDENT',
    });
    const category = await createCategory('Web Dev');

    const res = await request(app)
      .post('/api/v1/teacher/courses')
      .set('Authorization', `Bearer ${student.accessToken}`)
      .send({
        title: 'Student Attempt',
        description: 'A valid description long enough for the course.',
        categoryId: category.id,
        level: 'BEGINNER',
        language: 'en',
      });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('AUTH_FORBIDDEN');
  });

  it('admin cannot create a course via the teacher endpoint (403)', async () => {
    const admin = await createUser(app, {
      email: 'admin1@example.com',
      role: 'ADMIN',
    });
    const category = await createCategory('Web Dev');

    const res = await request(app)
      .post('/api/v1/teacher/courses')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({
        title: 'Admin Attempt',
        description: 'A valid description long enough for the course.',
        categoryId: category.id,
        level: 'BEGINNER',
        language: 'en',
      });

    expect(res.status).toBe(403);
  });

  it('generates a unique slug when title collides', async () => {
    const teacher = await createUser(app, {
      email: 'teacher1@example.com',
      role: 'TEACHER',
    });
    const category = await createCategory('Web Dev');
    const payload = {
      title: 'Duplicate Title',
      description:
        'A valid description long enough to pass the minimum validation rule.',
      categoryId: category.id,
      level: 'BEGINNER' as const,
      language: 'en' as const,
    };

    const res1 = await request(app)
      .post('/api/v1/teacher/courses')
      .set('Authorization', `Bearer ${teacher.accessToken}`)
      .send(payload);

    const res2 = await request(app)
      .post('/api/v1/teacher/courses')
      .set('Authorization', `Bearer ${teacher.accessToken}`)
      .send(payload);

    expect(res1.status).toBe(201);
    expect(res2.status).toBe(201);
    expect(res1.body.data.slug).toBe('duplicate-title');
    expect(res2.body.data.slug).toBe('duplicate-title-2');
  });

  it('returns 400 for missing category', async () => {
    const teacher = await createUser(app, {
      email: 'teacher1@example.com',
      role: 'TEACHER',
    });

    const res = await request(app)
      .post('/api/v1/teacher/courses')
      .set('Authorization', `Bearer ${teacher.accessToken}`)
      .send({
        title: 'Bad Category',
        description: 'A valid description long enough for the course.',
        categoryId: '00000000-0000-0000-0000-000000000000',
        level: 'BEGINNER',
        language: 'en',
      });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_CATEGORY');
  });
});

describe('Courses — Authorization', () => {
  it('teacher lists only their own courses', async () => {
    const teacherA = await createUser(app, {
      email: 'teachera@example.com',
      role: 'TEACHER',
    });
    const teacherB = await createUser(app, {
      email: 'teacherb@example.com',
      role: 'TEACHER',
    });

    await createCourse(teacherA.id, { title: 'Course A', status: 'PUBLISHED' });
    await createCourse(teacherB.id, { title: 'Course B', status: 'PUBLISHED' });

    const res = await request(app)
      .get('/api/v1/teacher/courses')
      .set('Authorization', `Bearer ${teacherA.accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].title).toBe('Course A');
  });

  it('teacher cannot update another teacher’s course (404)', async () => {
    const teacherA = await createUser(app, {
      email: 'teachera@example.com',
      role: 'TEACHER',
    });
    const teacherB = await createUser(app, {
      email: 'teacherb@example.com',
      role: 'TEACHER',
    });

    const course = await createCourse(teacherA.id, {
      title: 'Protected Course',
      status: 'DRAFT',
    });

    const res = await request(app)
      .patch(`/api/v1/teacher/courses/${course.id}`)
      .set('Authorization', `Bearer ${teacherB.accessToken}`)
      .send({ title: 'Hijacked Title' });

    // findOwnCourse returns null because instructorId doesn't match → 404
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('COURSE_NOT_FOUND');
  });

  it('teacher can update their own DRAFT course', async () => {
    const teacher = await createUser(app, {
      email: 'teacher1@example.com',
      role: 'TEACHER',
    });
    const course = await createCourse(teacher.id, {
      title: 'Original Title',
      status: 'DRAFT',
    });

    const res = await request(app)
      .patch(`/api/v1/teacher/courses/${course.id}`)
      .set('Authorization', `Bearer ${teacher.accessToken}`)
      .send({ title: 'Updated Title' });

    expect(res.status).toBe(200);
    expect(res.body.data.title).toBe('Updated Title');
  });

  it('teacher cannot update a PUBLISHED course (403)', async () => {
    const teacher = await createUser(app, {
      email: 'teacher1@example.com',
      role: 'TEACHER',
    });
    const course = await createCourse(teacher.id, {
      title: 'Published Course',
      status: 'PUBLISHED',
    });

    const res = await request(app)
      .patch(`/api/v1/teacher/courses/${course.id}`)
      .set('Authorization', `Bearer ${teacher.accessToken}`)
      .send({ title: 'Hijacked Title' });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('COURSE_NOT_EDITABLE');
  });
});

describe('Courses — Submit for review', () => {
  it('rejects submission when course has no lessons (400)', async () => {
    const teacher = await createUser(app, {
      email: 'teacher1@example.com',
      role: 'TEACHER',
    });
    const course = await createCourse(teacher.id, {
      title: 'Empty Course',
      status: 'DRAFT',
      withLesson: false,
    });

    const res = await request(app)
      .post(`/api/v1/teacher/courses/${course.id}/submit`)
      .set('Authorization', `Bearer ${teacher.accessToken}`);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('COURSE_EMPTY');
  });

  it('transitions DRAFT → PENDING_REVIEW when lessons exist', async () => {
    const teacher = await createUser(app, {
      email: 'teacher1@example.com',
      role: 'TEACHER',
    });
    const course = await createCourse(teacher.id, {
      title: 'Ready Course',
      status: 'DRAFT',
      withLesson: true,
    });

    const res = await request(app)
      .post(`/api/v1/teacher/courses/${course.id}/submit`)
      .set('Authorization', `Bearer ${teacher.accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('PENDING_REVIEW');
  });
});

describe('Courses — Public catalog', () => {
  it('only returns PUBLISHED courses', async () => {
    const teacher = await createUser(app, {
      email: 'teacher1@example.com',
      role: 'TEACHER',
    });

    await createCourse(teacher.id, { title: 'Published 1', status: 'PUBLISHED' });
    await createCourse(teacher.id, { title: 'Draft 1', status: 'DRAFT' });
    await createCourse(teacher.id, { title: 'Pending 1', status: 'PENDING_REVIEW' });

    const res = await request(app).get('/api/v1/courses');

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].title).toBe('Published 1');
  });

  it('filters by level', async () => {
    const teacher = await createUser(app, {
      email: 'teacher1@example.com',
      role: 'TEACHER',
    });

    await createCourse(teacher.id, {
      title: 'Beginner Course',
      status: 'PUBLISHED',
      level: 'BEGINNER',
    });
    await createCourse(teacher.id, {
      title: 'Advanced Course',
      status: 'PUBLISHED',
      level: 'ADVANCED',
    });

    const res = await request(app).get('/api/v1/courses?level=BEGINNER');

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].title).toBe('Beginner Course');
  });

  it('returns 404 for a DRAFT course by slug', async () => {
    const teacher = await createUser(app, {
      email: 'teacher1@example.com',
      role: 'TEACHER',
    });
    const course = await createCourse(teacher.id, {
      title: 'Secret Draft',
      slug: 'secret-draft',
      status: 'DRAFT',
    });

    const res = await request(app).get(`/api/v1/courses/${course.slug}`);

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('COURSE_NOT_FOUND');
  });

  it('returns full course structure for PUBLISHED', async () => {
    const teacher = await createUser(app, {
      email: 'teacher1@example.com',
      role: 'TEACHER',
    });
    const course = await createCourse(teacher.id, {
      title: 'Full Course',
      slug: 'full-course',
      status: 'PUBLISHED',
      withLesson: true,
    });

    const res = await request(app).get(`/api/v1/courses/${course.slug}`);

    expect(res.status).toBe(200);
    expect(res.body.data.slug).toBe('full-course');
    expect(res.body.data.modules).toHaveLength(1);
    expect(res.body.data.modules[0].lessons).toHaveLength(2);
    expect(res.body.data.instructor.fullName).toBeDefined();
    expect(res.body.data.averageRating).toBe(0);
    expect(res.body.data.reviewCount).toBe(0);
  });
});