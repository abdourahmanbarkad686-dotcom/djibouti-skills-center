import { prisma } from '../../config/database.js';

export const searchRepository = {
  courses(q: string, take: number) {
    return prisma.course.findMany({
      where: {
        status: 'PUBLISHED',
        OR: [
          { title: { contains: q, mode: 'insensitive' } },
          { description: { contains: q, mode: 'insensitive' } },
        ],
      },
      take,
      orderBy: { publishedAt: 'desc' },
      select: {
        id: true,
        slug: true,
        title: true,
        level: true,
        thumbnailUrl: true,
        category: { select: { name: true } },
        instructor: { select: { fullName: true } },
        _count: { select: { enrollments: true } },
      },
    });
  },

  jobs(q: string, take: number) {
    return prisma.job.findMany({
      where: {
        status: 'PUBLISHED',
        OR: [
          { title: { contains: q, mode: 'insensitive' } },
          { description: { contains: q, mode: 'insensitive' } },
          { company: { name: { contains: q, mode: 'insensitive' } } },
        ],
      },
      take,
      orderBy: { publishedAt: 'desc' },
      select: {
        id: true,
        title: true,
        type: true,
        level: true,
        location: true,
        isRemote: true,
        company: { select: { name: true, logoUrl: true } },
      },
    });
  },

  skills(q: string, take: number) {
    return prisma.skill.findMany({
      where: { name: { contains: q, mode: 'insensitive' } },
      take,
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        slug: true,
        _count: { select: { courses: true } },
      },
    });
  },
};