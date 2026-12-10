import { AppError } from '../../utils/AppError.js';
import { hashPassword, verifyPassword } from '../../utils/password.js';
import { signAccessToken } from '../../utils/jwt.js';
import {
  generateRefreshToken,
  hashRefreshToken,
  generateFamilyId,
} from '../../utils/refreshToken.js';
import { authRepository } from './auth.repository.js';
import type { RegisterInput, LoginInput } from './auth.schemas.js';

const REFRESH_TOKEN_TTL_DAYS = 7;

function computeRefreshExpiry(): Date {
  const d = new Date();
  d.setDate(d.getDate() + REFRESH_TOKEN_TTL_DAYS);
  return d;
}

export interface AuthResult {
  user: {
    id: string;
    email: string;
    fullName: string;
    role: string;
    preferredLocale: string;
  };
  accessToken: string;
  refreshToken: string;
}

interface IssuanceMeta {
  userAgent?: string;
  ipAddress?: string;
}

function publicUser(user: {
  id: string;
  email: string;
  fullName: string;
  role: string;
  preferredLocale: string;
}) {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    preferredLocale: user.preferredLocale,
  };
}

async function issueTokens(
  user: { id: string; email: string; role: string },
  meta: IssuanceMeta,
): Promise<{ accessToken: string; refreshToken: string }> {
  const accessToken = signAccessToken({
    userId: user.id,
    email: user.email,
    role: user.role,
  });

  const refreshToken = generateRefreshToken();
  const tokenHash = hashRefreshToken(refreshToken);
  const familyId = generateFamilyId();

  await authRepository.createRefreshToken({
    userId: user.id,
    tokenHash,
    familyId,
    expiresAt: computeRefreshExpiry(),
    userAgent: meta.userAgent,
    ipAddress: meta.ipAddress,
  });

  return { accessToken, refreshToken };
}

export const authService = {
  async register(input: RegisterInput, meta: IssuanceMeta): Promise<AuthResult> {
    const existing = await authRepository.findUserByEmail(input.email);
    if (existing) {
      throw new AppError(409, 'AUTH_EMAIL_EXISTS', 'This email is already registered');
    }

    const passwordHash = await hashPassword(input.password);

    const user = await authRepository.createUserWithProfile({
      email: input.email,
      passwordHash,
      fullName: input.fullName,
      role: input.role,
      preferredLocale: input.preferredLocale,
    });

    const { accessToken, refreshToken } = await issueTokens(user, meta);

    return { user: publicUser(user), accessToken, refreshToken };
  },

  async login(input: LoginInput, meta: IssuanceMeta): Promise<AuthResult> {
    const user = await authRepository.findUserByEmail(input.email);

    if (!user) {
      throw new AppError(401, 'AUTH_INVALID_CREDENTIALS', 'Invalid email or password');
    }

    if (user.status === 'SUSPENDED') {
      throw new AppError(
        403,
        'AUTH_ACCOUNT_SUSPENDED',
        'Your account has been suspended. Contact support.',
      );
    }

    const passwordOk = await verifyPassword(input.password, user.passwordHash);
    if (!passwordOk) {
      throw new AppError(401, 'AUTH_INVALID_CREDENTIALS', 'Invalid email or password');
    }

    const { accessToken, refreshToken } = await issueTokens(user, meta);

    return { user: publicUser(user), accessToken, refreshToken };
  },

  async refresh(rawToken: string, meta: IssuanceMeta): Promise<AuthResult> {
    const tokenHash = hashRefreshToken(rawToken);
    const stored = await authRepository.findRefreshTokenByHash(tokenHash);

    if (!stored) {
      throw new AppError(401, 'AUTH_INVALID_REFRESH', 'Invalid refresh token');
    }

    // Reuse detection: a revoked token being presented signals potential theft.
    // Revoke the whole family to shut down every related session.
    if (stored.revokedAt) {
      await authRepository.revokeFamily(stored.familyId);
      throw new AppError(
        401,
        'AUTH_TOKEN_REUSED',
        'Refresh token reuse detected. All sessions revoked for safety.',
      );
    }

    if (stored.expiresAt < new Date()) {
      throw new AppError(401, 'AUTH_REFRESH_EXPIRED', 'Refresh token expired');
    }

    const user = await authRepository.findUserById(stored.userId);
    if (!user || user.status === 'SUSPENDED') {
      throw new AppError(401, 'AUTH_INVALID_REFRESH', 'Invalid refresh token');
    }

    // Rotation: revoke old, issue new one in the SAME family.
    await authRepository.revokeRefreshToken(stored.id);

    const newRefreshToken = generateRefreshToken();
    const newTokenHash = hashRefreshToken(newRefreshToken);

    await authRepository.createRefreshToken({
      userId: user.id,
      tokenHash: newTokenHash,
      familyId: stored.familyId,
      expiresAt: computeRefreshExpiry(),
      userAgent: meta.userAgent,
      ipAddress: meta.ipAddress,
    });

    const accessToken = signAccessToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    return { user: publicUser(user), accessToken, refreshToken: newRefreshToken };
  },

  async logout(rawToken: string): Promise<void> {
    const tokenHash = hashRefreshToken(rawToken);
    const stored = await authRepository.findRefreshTokenByHash(tokenHash);

    // Silent no-op if token not found — do not leak whether a token was valid.
    if (stored && !stored.revokedAt) {
      await authRepository.revokeRefreshToken(stored.id);
    }
  },

  async getMe(userId: string) {
    const user = await authRepository.findUserById(userId);
    if (!user) {
      throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
    }
    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      preferredLocale: user.preferredLocale,
      avatarUrl: user.avatarUrl,
      emailVerifiedAt: user.emailVerifiedAt,
      createdAt: user.createdAt,
    };
  },

  async updateLocale(userId: string, preferredLocale: string) {
    const user = await authRepository.findUserById(userId);
    if (!user) {
      throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
    }
    const updated = await authRepository.updatePreferredLocale(userId, preferredLocale);
    return { preferredLocale: updated.preferredLocale };
  },
};