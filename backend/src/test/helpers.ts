import request from 'supertest';
import type { Express } from 'express';
import { prisma } from '../config/database.js';
import { hashPassword } from '../utils/password.js';

export interface SeededUser {
  id: string;
  email: string;
  password: string;
  accessToken: string;
  refreshCookie: string;
}

/**
 * Create a user directly in the DB + log them in.
 *
 * IMPORTANT: Email is normalized to lowercase — this mirrors what the
 * register endpoint does via Zod's `.toLowerCase()`. If we skipped this,
 * mixed-case emails would register fine but fail to log in.
 */
export async function createUser(
  app: Express,
  options: {
    email: string;
    password?: string;
    role?: 'STUDENT' | 'TEACHER' | 'ADMIN' | 'COMPANY';
    fullName?: string;
    status?: 'ACTIVE' | 'SUSPENDED' | 'PENDING';
    skipLogin?: boolean;
  },
): Promise<SeededUser> {
  const password = options.password ?? 'Password123!';
  const role = options.role ?? 'STUDENT';
  const status = options.status ?? 'ACTIVE';
  // Normalize to lowercase — matches register endpoint behavior
  const email = options.email.toLowerCase();

  const created = await prisma.user.create({
    data: {
      email,
      passwordHash: await hashPassword(password),
      fullName: options.fullName ?? 'Test User',
      role,
      status,
      ...(role === 'STUDENT'
        ? { studentProfile: { create: { languages: [] } } }
        : {}),
      ...(role === 'TEACHER'
        ? { teacherProfile: { create: { expertise: [], approvedAt: new Date() } } }
        : {}),
    },
  });

  if (options.skipLogin || status === 'SUSPENDED') {
    return {
      id: created.id,
      email,
      password,
      accessToken: '',
      refreshCookie: '',
    };
  }

  const res = await request(app)
    .post('/api/v1/auth/login')
    .send({ email, password });

  if (res.status !== 200) {
    throw new Error(
      `Failed to log in test user ${email}: ${res.status} ${JSON.stringify(res.body)}`,
    );
  }

  const cookies = res.headers['set-cookie'];
  const refreshCookie = Array.isArray(cookies)
    ? cookies.find((c) => c.startsWith('djl_refresh=')) ?? ''
    : '';

  return {
    id: res.body.data.user.id,
    email,
    password,
    accessToken: res.body.data.accessToken,
    refreshCookie,
  };
}

export async function createCategory(name = 'Test Category') {
  const slug = name.toLowerCase().replace(/\s+/g, '-');
  return prisma.category.create({
    data: { name, slug, description: null },
  });
}

export async function createSkill(name = 'Test Skill') {
  const slug = name.toLowerCase().replace(/\s+/g, '-');
  return prisma.skill.create({ data: { name, slug } });
}

/** Returns an existing category id, or creates a fresh one. */
export async function ensureCategory(providedId?: string): Promise<string> {
  if (providedId) return providedId;
  const existing = await prisma.category.findFirst();
  if (existing) return existing.id;
  const created = await prisma.category.create({
    data: { name: 'Test Cat', slug: 'test-cat' },
  });
  return created.id;
}

export interface SeededCourse {
  id: string;
  slug: string;
  title: string;
  lessonIds: string[];
}

export async function createCourse(
  instructorId: string,
  options?: {
    title?: string;
    slug?: string;
    status?: 'DRAFT' | 'PENDING_REVIEW' | 'PUBLISHED' | 'REJECTED';
    level?: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
    categoryId?: string;
    withLesson?: boolean;
  },
): Promise<SeededCourse> {
  const title = options?.title ?? 'Test Course';
  const slug = options?.slug ?? title.toLowerCase().replace(/\s+/g, '-');
  const status = options?.status ?? 'PUBLISHED';
  const categoryId = await ensureCategory(options?.categoryId);

  const course = await prisma.course.create({
    data: {
      slug,
      title,
      description:
        'A test course with enough description length to pass the minimum validation.',
      categoryId,
      instructorId,
      level: options?.level ?? 'BEGINNER',
      language: 'en',
      status,
      publishedAt: status === 'PUBLISHED' ? new Date() : null,
      ...(options?.withLesson
        ? {
            modules: {
              create: {
                title: 'Module 1',
                position: 0,
                lessons: {
                  create: [
                    {
                      title: 'Lesson 1',
                      type: 'TEXT',
                      contentText: 'Some test content for the first lesson.',
                      position: 0,
                    },
                    {
                      title: 'Lesson 2',
                      type: 'TEXT',
                      contentText: 'Some more test content for the second lesson.',
                      position: 1,
                    },
                  ],
                },
              },
            },
          }
        : {}),
    },
    include: {
      modules: {
        include: { lessons: true },
      },
    },
  });

  const lessonIds = course.modules.flatMap((m) => m.lessons.map((l) => l.id));

  return {
    id: course.id,
    slug: course.slug,
    title: course.title,
    lessonIds,
  };
}