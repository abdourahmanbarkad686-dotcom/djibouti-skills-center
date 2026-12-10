import { prisma } from '../../config/database.js';
import type { Prisma } from '@prisma/client';

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 180);
}

export const careerRepository = {
  // ---------- Company ----------
  findCompanyByUserId(userId: string) {
    return prisma.company.findUnique({ where: { userId } });
  },

  findCompanyBySlug(slug: string) {
    return prisma.company.findUnique({ where: { slug } });
  },

  async createCompany(data: {
    userId: string;
    name: string;
    description?: string;
    logoUrl?: string;
    website?: string;
    industry?: string;
    size?: string;
    location?: string;
  }) {
    let base = slugify(data.name) || 'company';
    let slug = base;
    let i = 1;
    while (await prisma.company.findUnique({ where: { slug } })) {
      i += 1;
      slug = `${base}-${i}`;
    }
    return prisma.company.create({ data: { ...data, slug } });
  },

  updateCompany(companyId: string, data: Prisma.CompanyUpdateInput) {
    return prisma.company.update({ where: { id: companyId }, data });
  },

  verifyCompany(companyId: string) {
    return prisma.company.update({
      where: { id: companyId },
      data: { verifiedAt: new Date(), rejectionReason: null },
    });
  },

  rejectCompany(companyId: string, reason: string) {
    return prisma.company.update({
      where: { id: companyId },
      data: { verifiedAt: null, rejectionReason: reason },
    });
  },

  async listCompanies(opts: { verified?: boolean; skip: number; take: number }) {
    const where: Prisma.CompanyWhereInput =
      opts.verified === true
        ? { verifiedAt: { not: null } }
        : opts.verified === false
          ? { verifiedAt: null, rejectionReason: null }
          : {};

    const [items, total] = await Promise.all([
      prisma.company.findMany({
        where,
        skip: opts.skip,
        take: opts.take,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, email: true, fullName: true, status: true } },
          _count: { select: { jobs: true } },
        },
      }),
      prisma.company.count({ where }),
    ]);

    return { items, total };
  },

  // ---------- Job ----------
  async listJobs(opts: {
    q?: string;
    type?: string;
    level?: string;
    remote?: boolean;
    companySlug?: string;
    status: 'PUBLISHED';
    skip: number;
    take: number;
  }) {
    const where: Prisma.JobWhereInput = {
      status: opts.status,
      ...(opts.q
        ? {
            OR: [
              { title: { contains: opts.q, mode: 'insensitive' } },
              { description: { contains: opts.q, mode: 'insensitive' } },
              { company: { name: { contains: opts.q, mode: 'insensitive' } } },
            ],
          }
        : {}),
      ...(opts.type ? { type: opts.type as never } : {}),
      ...(opts.level ? { level: opts.level as never } : {}),
      ...(opts.remote !== undefined ? { isRemote: opts.remote } : {}),
      ...(opts.companySlug ? { company: { slug: opts.companySlug } } : {}),
    };

    const [items, total] = await Promise.all([
      prisma.job.findMany({
        where,
        skip: opts.skip,
        take: opts.take,
        orderBy: { publishedAt: 'desc' },
        include: {
          company: {
            select: {
              id: true,
              name: true,
              slug: true,
              logoUrl: true,
              location: true,
              industry: true,
            },
          },
          _count: { select: { applications: true } },
        },
      }),
      prisma.job.count({ where }),
    ]);

    return { items, total };
  },

  findJobById(id: string) {
    return prisma.job.findUnique({
      where: { id },
      include: {
        company: {
          select: {
            id: true,
            name: true,
            slug: true,
            logoUrl: true,
            website: true,
            location: true,
            industry: true,
            size: true,
            description: true,
          },
        },
        _count: { select: { applications: true } },
      },
    });
  },

  listCompanyJobs(companyId: string) {
    return prisma.job.findMany({
      where: { companyId },
      orderBy: { updatedAt: 'desc' },
      include: {
        _count: { select: { applications: true } },
      },
    });
  },

  findCompanyJob(jobId: string, companyId: string) {
    return prisma.job.findFirst({
      where: { id: jobId, companyId },
    });
  },

  createJob(data: Prisma.JobUncheckedCreateInput) {
    return prisma.job.create({ data });
  },

  updateJob(jobId: string, data: Prisma.JobUpdateInput) {
    return prisma.job.update({ where: { id: jobId }, data });
  },

  deleteJob(jobId: string) {
    return prisma.job.delete({ where: { id: jobId } });
  },

  // ---------- Application ----------
  findApplication(jobId: string, userId: string) {
    return prisma.application.findUnique({
      where: { jobId_userId: { jobId, userId } },
    });
  },

  findApplicationById(id: string) {
    return prisma.application.findUnique({
      where: { id },
      include: {
        job: {
          select: {
            id: true,
            title: true,
            type: true,
            company: { select: { id: true, name: true, slug: true } },
          },
        },
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            avatarUrl: true,
            studentProfile: true,
            studentSkills: {
              include: {
                skill: { select: { id: true, name: true, slug: true } },
              },
            },
          },
        },
      },
    });
  },

  createApplication(data: Prisma.ApplicationUncheckedCreateInput) {
    return prisma.application.create({ data });
  },

  updateApplication(id: string, data: Prisma.ApplicationUpdateInput) {
    return prisma.application.update({ where: { id }, data });
  },

  deleteApplication(id: string) {
    return prisma.application.delete({ where: { id } });
  },

  listStudentApplications(userId: string) {
    return prisma.application.findMany({
      where: { userId },
      orderBy: { appliedAt: 'desc' },
      include: {
        job: {
          select: {
            id: true,
            title: true,
            type: true,
            level: true,
            status: true,
            location: true,
            isRemote: true,
            company: { select: { id: true, name: true, slug: true, logoUrl: true } },
          },
        },
      },
    });
  },

  listJobApplications(jobId: string) {
    return prisma.application.findMany({
      where: { jobId },
      orderBy: { appliedAt: 'desc' },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            avatarUrl: true,
            studentSkills: {
              include: { skill: { select: { id: true, name: true } } },
            },
            certificates: {
              where: { status: 'VALID' },
              select: {
                id: true,
                number: true,
                course: { select: { title: true } },
              },
            },
          },
        },
      },
    });
  },

  // ---------- Skills ----------
  async addStudentSkill(userId: string, skillId: string) {
    return prisma.studentSkill.upsert({
      where: { userId_skillId: { userId, skillId } },
      update: {},
      create: { userId, skillId, source: 'MANUAL' },
    });
  },

  removeStudentSkill(userId: string, skillId: string) {
    return prisma.studentSkill.deleteMany({
      where: { userId, skillId, source: 'MANUAL' },
    });
  },

  listStudentSkills(userId: string) {
    return prisma.studentSkill.findMany({
      where: { userId },
      orderBy: [{ source: 'asc' }, { createdAt: 'desc' }],
      include: {
        skill: { select: { id: true, name: true, slug: true } },
        course: { select: { id: true, slug: true, title: true } },
      },
    });
  },

  /**
   * Called when a course is completed. For every Skill attached to that
   * course, ensures the student has a StudentSkill row with source=COURSE.
   */
  async autoDeriveSkillsFromCourse(userId: string, courseId: string) {
    const courseSkills = await prisma.courseSkill.findMany({
      where: { courseId },
      select: { skillId: true },
    });

    if (courseSkills.length === 0) return;

    await Promise.all(
      courseSkills.map((cs) =>
        prisma.studentSkill.upsert({
          where: { userId_skillId: { userId, skillId: cs.skillId } },
          update: { source: 'COURSE', courseId },
          create: {
            userId,
            skillId: cs.skillId,
            source: 'COURSE',
            courseId,
          },
        }),
      ),
    );
  },
};