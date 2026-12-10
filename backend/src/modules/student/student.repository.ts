import { prisma } from '../../config/database.js';

export const studentRepository = {
  findUserWithProfile(userId: string) {
    return prisma.user.findUnique({
      where: { id: userId },
      include: { studentProfile: true },
    });
  },

  updateProfile(userId: string, userData: { fullName?: string }, profileData: Record<string, unknown>) {
    return prisma.$transaction([
      prisma.user.update({ where: { id: userId }, data: userData }),
      prisma.studentProfile.upsert({
        where: { userId },
        update: profileData,
        create: { userId, languages: [], ...profileData },
      }),
    ]);
  },
};