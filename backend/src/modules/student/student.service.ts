import { Prisma } from '@prisma/client';
import { AppError } from '../../utils/AppError.js';
import { studentRepository } from './student.repository.js';
import type { UpdateProfileInput } from './student.schemas.js';

function cleanText(value: string | undefined): string | null | undefined {
  if (value === undefined) return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function normalizeLinks(
  links: UpdateProfileInput['links'],
): Prisma.InputJsonValue | typeof Prisma.JsonNull | undefined {
  if (!links) return undefined;
  const cleaned: Record<string, string> = {};
  if (links.github) cleaned.github = links.github;
  if (links.linkedin) cleaned.linkedin = links.linkedin;
  if (links.portfolio) cleaned.portfolio = links.portfolio;
  return Object.keys(cleaned).length > 0 ? cleaned : Prisma.JsonNull;
}

export const studentService = {
  async getProfile(userId: string) {
    const user = await studentRepository.findUserWithProfile(userId);
    if (!user) throw new AppError(404, 'USER_NOT_FOUND', 'User not found');

    return {
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        avatarUrl: user.avatarUrl,
        preferredLocale: user.preferredLocale,
        emailVerifiedAt: user.emailVerifiedAt,
        createdAt: user.createdAt,
      },
      profile: user.studentProfile ?? {
        id: null,
        userId: user.id,
        bio: null,
        languages: [],
        links: null,
        cvUrl: null,
        careerGoal: null,
      },
    };
  },

  async updateProfile(userId: string, input: UpdateProfileInput) {
    const user = await studentRepository.findUserWithProfile(userId);
    if (!user) throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
    if (user.role !== 'STUDENT') {
      throw new AppError(403, 'AUTH_FORBIDDEN', 'Only students can update this profile');
    }

    const userData: { fullName?: string } = {};
    if (input.fullName !== undefined) userData.fullName = input.fullName.trim();

    const profileData: Record<string, unknown> = {};
    const bio = cleanText(input.bio);
    if (bio !== undefined) profileData.bio = bio;

    const careerGoal = cleanText(input.careerGoal);
    if (careerGoal !== undefined) profileData.careerGoal = careerGoal;

    const cvUrl = cleanText(input.cvUrl);
    if (cvUrl !== undefined) profileData.cvUrl = cvUrl;

    if (input.languages !== undefined) profileData.languages = input.languages;

    const links = normalizeLinks(input.links);
    if (links !== undefined) profileData.links = links;

    await studentRepository.updateProfile(userId, userData, profileData);

    return this.getProfile(userId);
  },
};