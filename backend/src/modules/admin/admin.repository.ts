import { prisma } from '../../config/database.js';
import type { Prisma } from '@prisma/client';

export const adminRepository = {
  // ---------- Dashboard ----------
  async dashboardCounts() {
    const [
      usersTotal,
      usersByRole,
      coursesByStatus,
      enrollmentsTotal,
      certificatesTotal,
      pendingCount,
      recentUsers,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.groupBy({ by: ['role'], _count: true }),
      prisma.course.groupBy({ by: ['status'], _count: true }),
      prisma.enrollment.count(),
      prisma.certificate.count(),
      prisma.course.count({ where: { status: 'PENDING_REVIEW' } }),
      prisma.user.count({
        where: {
          createdAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
        },
      }),
    ]);

    return {
      usersTotal,
      usersByRole: Object.fromEntries(
        usersByRole.map((r) => [r.role, r._count]),
      ) as Record<string, number>,
      coursesByStatus: Object.fromEntries(
        coursesByStatus.map((r) => [r.status, r._count]),
      ) as Record<string, number>,
      enrollmentsTotal,
      certificatesTotal,
      pendingCount,
      recentUsers,
    };
  },

  recentActivity(limit = 10) {
    return prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: limit,
      include: {
        actor: { select: { id: true, fullName: true, email: true } },
      },
    });
  },

  // ---------- Courses ----------
  async listCourses(opts: {
    status?: string;
    q?: string;
    skip: number;
    take: number;
  }) {
    const where: Prisma.CourseWhereInput = {};
    if (opts.status) where.status = opts.status as never;
    if (opts.q) {
      where.OR = [
        { title: { contains: opts.q, mode: 'insensitive' } },
        { slug: { contains: opts.q, mode: 'insensitive' } },
        { instructor: { fullName: { contains: opts.q, mode: 'insensitive' } } },
      ];
    }

    const [items, total] = await Promise.all([
      prisma.course.findMany({
        where,
        skip: opts.skip,
        take: opts.take,
        orderBy: { updatedAt: 'desc' },
        include: {
          category: true,
          instructor: { select: { id: true, fullName: true, email: true } },
          _count: { select: { enrollments: true, modules: true } },
        },
      }),
      prisma.course.count({ where }),
    ]);

    return { items, total };
  },

  findCourseById(courseId: string) {
    return prisma.course.findUnique({
      where: { id: courseId },
      include: {
        category: true,
        instructor: { select: { id: true, fullName: true, email: true } },
      },
    });
  },

  // NEW — full course detail with modules/lessons/skills for admin review
  findCourseForReview(courseId: string) {
    return prisma.course.findUnique({
      where: { id: courseId },
      include: {
        category: true,
        instructor: { select: { id: true, fullName: true, email: true } },
        modules: {
          orderBy: { position: 'asc' },
          include: {
            lessons: { orderBy: { position: 'asc' } },
          },
        },
        skills: { include: { skill: true } },
        _count: { select: { enrollments: true } },
      },
    });
  },

  updateCourseStatus(
    courseId: string,
    status: Prisma.CourseUpdateInput['status'],
    extra?: { rejectionReason?: string | null; publishedAt?: Date | null },
  ) {
    return prisma.course.update({
      where: { id: courseId },
      data: {
        status,
        ...(extra?.rejectionReason !== undefined
          ? { rejectionReason: extra.rejectionReason }
          : {}),
        ...(extra?.publishedAt !== undefined ? { publishedAt: extra.publishedAt } : {}),
      },
    });
  },

  // ---------- Users ----------
  async listUsers(opts: {
    role?: string;
    status?: string;
    q?: string;
    skip: number;
    take: number;
  }) {
    const where: Prisma.UserWhereInput = {};
    if (opts.role) where.role = opts.role as never;
    if (opts.status) where.status = opts.status as never;
    if (opts.q) {
      where.OR = [
        { fullName: { contains: opts.q, mode: 'insensitive' } },
        { email: { contains: opts.q, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip: opts.skip,
        take: opts.take,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          fullName: true,
          role: true,
          status: true,
          avatarUrl: true,
          createdAt: true,
          emailVerifiedAt: true,
          _count: { select: { enrollments: true, coursesInstructed: true } },
        },
      }),
      prisma.user.count({ where }),
    ]);

    return { items, total };
  },

  findUserById(userId: string) {
    return prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        status: true,
      },
    });
  },

  updateUserStatus(userId: string, status: 'ACTIVE' | 'SUSPENDED') {
    return prisma.user.update({ where: { id: userId }, data: { status } });
  },

  // ---------- Categories ----------
  listCategories() {
    return prisma.category.findMany({
      orderBy: { name: 'asc' },
      include: { _count: { select: { courses: true } } },
    });
  },

  findCategoryById(id: string) {
    return prisma.category.findUnique({ where: { id } });
  },

  findCategoryBySlug(slug: string) {
    return prisma.category.findUnique({ where: { slug } });
  },

  createCategory(data: { name: string; slug: string; description?: string }) {
    return prisma.category.create({ data });
  },

  updateCategory(id: string, data: Prisma.CategoryUpdateInput) {
    return prisma.category.update({ where: { id }, data });
  },

  deleteCategory(id: string) {
    return prisma.category.delete({ where: { id } });
  },

  countCoursesInCategory(categoryId: string) {
    return prisma.course.count({ where: { categoryId } });
  },

  // ---------- Skills ----------
  listSkills() {
    return prisma.skill.findMany({
      orderBy: { name: 'asc' },
      include: { _count: { select: { courses: true } } },
    });
  },

  findSkillById(id: string) {
    return prisma.skill.findUnique({ where: { id } });
  },

  findSkillBySlug(slug: string) {
    return prisma.skill.findUnique({ where: { slug } });
  },

  createSkill(data: { name: string; slug: string }) {
    return prisma.skill.create({ data });
  },

  updateSkill(id: string, data: Prisma.SkillUpdateInput) {
    return prisma.skill.update({ where: { id }, data });
  },

  deleteSkill(id: string) {
    return prisma.skill.delete({ where: { id } });
  },

  countCoursesUsingSkill(skillId: string) {
    return prisma.courseSkill.count({ where: { skillId } });
  },

  // ---------- Audit ----------
  async listAuditLogs(opts: {
    action?: string;
    skip: number;
    take: number;
  }) {
    const where: Prisma.AuditLogWhereInput = {};
    if (opts.action) where.action = { contains: opts.action, mode: 'insensitive' };

    const [items, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        skip: opts.skip,
        take: opts.take,
        orderBy: { createdAt: 'desc' },
        include: {
          actor: { select: { id: true, fullName: true, email: true } },
        },
      }),
      prisma.auditLog.count({ where }),
    ]);

    return { items, total };
  },
};