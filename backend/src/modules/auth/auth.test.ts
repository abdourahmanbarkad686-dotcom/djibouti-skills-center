import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../../app.js';
import { prisma } from '../../config/database.js';
import { createUser } from '../../test/helpers.js';

const app = createApp();

/** Decode a JWT payload without verifying signature (fine for tests). */
function decodeJwtPayload(token: string): Record<string, unknown> {
  const parts = token.split('.');
  const payload = Buffer.from(parts[1], 'base64url').toString('utf-8');
  return JSON.parse(payload);
}

describe('Auth — Register', () => {
  it('creates a STUDENT account and returns a token', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        email: 'new@example.com',
        password: 'Password123!',
        fullName: 'New User',
        role: 'STUDENT',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe('new@example.com');
    expect(res.body.data.user.role).toBe('STUDENT');
    expect(res.body.data.accessToken).toBeDefined();

    const setCookie = res.headers['set-cookie'] as unknown as string[];
    expect(
      setCookie.some(
        (c) => c.startsWith('djl_refresh=') && c.includes('HttpOnly'),
      ),
    ).toBe(true);

    const user = await prisma.user.findUnique({
      where: { email: 'new@example.com' },
      include: { studentProfile: true },
    });
    expect(user?.studentProfile).not.toBeNull();
  });

  it('rejects duplicate email', async () => {
    await createUser(app, { email: 'taken@example.com' });

    const res = await request(app).post('/api/v1/auth/register').send({
      email: 'taken@example.com',
      password: 'Password123!',
      fullName: 'Duplicate',
      role: 'STUDENT',
    });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('AUTH_EMAIL_EXISTS');
  });

  it('rejects weak password', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      email: 'weak@example.com',
      password: 'short',
      fullName: 'Weak User',
      role: 'STUDENT',
    });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details.password).toBeDefined();
  });

  it('rejects invalid email', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      email: 'not-an-email',
      password: 'Password123!',
      fullName: 'Bad Email',
      role: 'STUDENT',
    });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects ADMIN role registration', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      email: 'admin-wannabe@example.com',
      password: 'Password123!',
      fullName: 'Admin Wannabe',
      role: 'ADMIN',
    });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});

describe('Auth — Login', () => {
  it('returns access token + refresh cookie on valid credentials', async () => {
    await createUser(app, { email: 'user@example.com' });

    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'user@example.com', password: 'Password123!' });

    expect(res.status).toBe(200);
    expect(res.body.data.accessToken).toBeDefined();
    expect(res.body.data.user.email).toBe('user@example.com');
  });

  it('rejects wrong password with generic message', async () => {
    await createUser(app, { email: 'user@example.com' });

    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'user@example.com', password: 'WrongPassword' });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('AUTH_INVALID_CREDENTIALS');
    expect(res.body.error.message).toBe('Invalid email or password');
  });

  it('rejects unknown email with the same generic message', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'nobody@example.com', password: 'Password123!' });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('AUTH_INVALID_CREDENTIALS');
    expect(res.body.error.message).toBe('Invalid email or password');
  });

  it('blocks suspended users', async () => {
    // Create the user directly — the helper skips login for suspended users
    await createUser(app, {
      email: 'suspended@example.com',
      status: 'SUSPENDED',
    });

    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'suspended@example.com', password: 'Password123!' });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('AUTH_ACCOUNT_SUSPENDED');
  });
});

describe('Auth — /me', () => {
  it('returns the current user with a valid token', async () => {
    const user = await createUser(app, { email: 'me@example.com' });

    const res = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${user.accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.user.email).toBe('me@example.com');
  });

  it('rejects requests without a token', async () => {
    const res = await request(app).get('/api/v1/auth/me');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('AUTH_REQUIRED');
  });

  it('rejects an invalid token', async () => {
    const res = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', 'Bearer not-a-real-token');

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('AUTH_INVALID_TOKEN');
  });
});

describe('Auth — Refresh', () => {
  it('issues a valid access token using the refresh cookie', async () => {
    const user = await createUser(app, { email: 'refresh@example.com' });

    const res = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', user.refreshCookie);

    expect(res.status).toBe(200);
    expect(res.body.data.authenticated).toBe(true);
    expect(res.body.data.accessToken).toBeDefined();

    // Verify the new token has a valid payload for the right user.
    // Don't compare strings — JWTs issued in the same second are identical.
    const payload = decodeJwtPayload(res.body.data.accessToken);
    expect(payload.userId).toBe(user.id);
    expect(payload.email).toBe('refresh@example.com');
  });

  it('rotates the refresh token (old one cannot be reused)', async () => {
    const user = await createUser(app, { email: 'rotate@example.com' });

    // First refresh — succeeds, rotates the token
    const res1 = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', user.refreshCookie);
    expect(res1.status).toBe(200);
    expect(res1.body.data.authenticated).toBe(true);

    // Second refresh with the OLD cookie — must NOT grant a new session
    const res2 = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', user.refreshCookie);

    // Either explicit 401 rejection, OR 200 with authenticated:false
    // (the backend uses the latter to avoid red console errors for anonymous users)
    const rejected =
      res2.status === 401 ||
      (res2.status === 200 && res2.body.data?.authenticated === false);

    expect(rejected).toBe(true);

    // If it somehow succeeded with authenticated:true, we have a real bug
    if (res2.status === 200 && res2.body.data?.authenticated === true) {
      throw new Error(
        'SECURITY BUG: Old refresh token still grants a new session after rotation',
      );
    }
  });

  it('returns authenticated: false when no cookie is sent', async () => {
    const res = await request(app).post('/api/v1/auth/refresh');
    // The refresh endpoint intentionally returns 200 with `authenticated: false`
    // rather than 401 — this avoids a red console error on every page load
    // by an anonymous visitor.
    expect(res.status).toBe(200);
    expect(res.body.data.authenticated).toBe(false);
    expect(res.body.data.accessToken).toBeUndefined();
  });
});

describe('Auth — Logout', () => {
  it('revokes the refresh token', async () => {
    const user = await createUser(app, { email: 'logout@example.com' });

    const logoutRes = await request(app)
      .post('/api/v1/auth/logout')
      .set('Cookie', user.refreshCookie);
    expect(logoutRes.status).toBe(204);

    // After logout, the old cookie must NOT grant a new session
    const refreshRes = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', user.refreshCookie);

    const rejected =
      refreshRes.status === 401 ||
      (refreshRes.status === 200 &&
        refreshRes.body.data?.authenticated === false);

    expect(rejected).toBe(true);

    if (
      refreshRes.status === 200 &&
      refreshRes.body.data?.authenticated === true
    ) {
      throw new Error(
        'SECURITY BUG: Refresh cookie still valid after logout',
      );
    }
  });
});