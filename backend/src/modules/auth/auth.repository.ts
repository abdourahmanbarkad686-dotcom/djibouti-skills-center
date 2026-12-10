import { prisma } from '../../config/database.js';

export const authRepository = {
  findUserByEmail(email: string) {
    return prisma.user.findUnique({ where: { email } });
  },

  findUserById(id: string) {
    return prisma.user.findUnique({ where: { id } });
  },

  createUserWithProfile(data: {
    email: string;
    passwordHash: string;
    fullName: string;
    role: 'STUDENT' | 'TEACHER';
    preferredLocale: string;
  }) {
    return prisma.user.create({
      data: {
        email: data.email,
        passwordHash: data.passwordHash,
        fullName: data.fullName,
        role: data.role,
        preferredLocale: data.preferredLocale,
        ...(data.role === 'STUDENT'
          ? { studentProfile: { create: { languages: [] } } }
          : { teacherProfile: { create: { expertise: [] } } }),
      },
      include: {
        studentProfile: true,
        teacherProfile: true,
      },
    });
  },

  createRefreshToken(data: {
    userId: string;
    tokenHash: string;
    familyId: string;
    expiresAt: Date;
    userAgent?: string;
    ipAddress?: string;
  }) {
    return prisma.refreshToken.create({ data });
  },

  findRefreshTokenByHash(tokenHash: string) {
    return prisma.refreshToken.findUnique({ where: { tokenHash } });
  },

  revokeRefreshToken(id: string) {
    return prisma.refreshToken.update({
      where: { id },
      data: { revokedAt: new Date() },
    });
  },

  revokeFamily(familyId: string) {
    return prisma.refreshToken.updateMany({
      where: { familyId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  },

  updatePreferredLocale(userId: string, preferredLocale: string) {
    return prisma.user.update({
      where: { id: userId },
      data: { preferredLocale },
    });
  },
};