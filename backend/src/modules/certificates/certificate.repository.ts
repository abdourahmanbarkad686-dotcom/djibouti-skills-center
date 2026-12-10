import { prisma } from '../../config/database.js';

export const certificateRepository = {
  findExistingForUserAndCourse(userId: string, courseId: string) {
    return prisma.certificate.findFirst({
      where: { userId, courseId },
      include: { verification: true },
    });
  },

  findById(id: string) {
    return prisma.certificate.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, fullName: true, email: true } },
        course: {
          select: {
            id: true,
            slug: true,
            title: true,
            level: true,
            language: true,
            category: { select: { name: true } },
            instructor: { select: { fullName: true } },
          },
        },
        verification: true,
      },
    });
  },

  findByNumber(number: string) {
    return prisma.certificate.findUnique({
      where: { number },
      include: {
        user: { select: { fullName: true } },
        course: { select: { title: true } },
        verification: true,
      },
    });
  },

  listForUser(userId: string) {
    return prisma.certificate.findMany({
      where: { userId },
      orderBy: { issuedAt: 'desc' },
      include: {
        course: {
          select: {
            id: true,
            slug: true,
            title: true,
            level: true,
            language: true,
            category: { select: { name: true } },
          },
        },
      },
    });
  },

  async listAll(opts: { skip: number; take: number; q?: string }) {
    const where = opts.q
      ? {
          OR: [
            { number: { contains: opts.q, mode: 'insensitive' as const } },
            { user: { fullName: { contains: opts.q, mode: 'insensitive' as const } } },
            { user: { email: { contains: opts.q, mode: 'insensitive' as const } } },
            { course: { title: { contains: opts.q, mode: 'insensitive' as const } } },
          ],
        }
      : {};

    const [items, total] = await Promise.all([
      prisma.certificate.findMany({
        where,
        skip: opts.skip,
        take: opts.take,
        orderBy: { issuedAt: 'desc' },
        include: {
          user: { select: { id: true, fullName: true, email: true } },
          course: { select: { id: true, title: true } },
        },
      }),
      prisma.certificate.count({ where }),
    ]);

    return { items, total };
  },

  async createInTransaction(
    userId: string,
    courseId: string,
    issuerName: string,
    verificationHash: string,
  ) {
    return prisma.$transaction(async (tx) => {
      const year = new Date().getFullYear();
      const lockKey = `cert_${year}`;
      // Serializable lock per calendar year prevents duplicate certificate numbers
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`;

      const prefix = `DJL-${year}-`;
      const last = await tx.certificate.findFirst({
        where: { number: { startsWith: prefix } },
        orderBy: { number: 'desc' },
        select: { number: true },
      });

      const nextSeq = last ? parseInt(last.number.slice(prefix.length), 10) + 1 : 1;
      const number = `${prefix}${String(nextSeq).padStart(6, '0')}`;

      return tx.certificate.create({
        data: {
          number,
          userId,
          courseId,
          issuerName,
          verification: {
            create: { verificationHash },
          },
        },
        include: {
          user: { select: { id: true, fullName: true, email: true } },
          course: { select: { id: true, slug: true, title: true } },
          verification: true,
        },
      });
    });
  },

  revoke(id: string) {
    return prisma.certificate.update({
      where: { id },
      data: { status: 'REVOKED' },
    });
  },

  async recordVerification(certificateId: string) {
    await prisma.certificateVerification.update({
      where: { certificateId },
      data: {
        verifiedCount: { increment: 1 },
        lastVerifiedAt: new Date(),
      },
    });
  },
};