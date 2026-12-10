import { test, expect } from '@playwright/test';

/**
 * Full user journey: register → dashboard → logout → login → dashboard.
 *
 * Uses a unique email per run so repeated executions don't hit
 * "email already exists".
 */
test('student can register, logout, and log back in', async ({ page }) => {
  const stamp = Date.now();
  const email = `e2e-${stamp}@example.com`;
  const password = 'Password123!';
  const fullName = `E2E User ${stamp}`;

  // ---------- 1. Go to register ----------
  await page.goto('/register');
  await expect(page.getByRole('heading', { name: /create your account/i })).toBeVisible();

  // ---------- 2. Fill the form ----------
  await page.getByLabel('Full name').fill(fullName);
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);

  // Student role is the default — no explicit click needed,
  // but we assert it's selected to be safe
  await expect(page.getByRole('radio', { name: 'Student' })).toBeChecked();

  // ---------- 3. Submit ----------
  await page.getByRole('button', { name: /create account/i }).click();

  // ---------- 4. Land on dashboard ----------
  await expect(page).toHaveURL(/\/dashboard$/);
  // Greeting is "Welcome back, E2E!" — assert part of it
  await expect(page.getByRole('heading', { name: /welcome back/i })).toBeVisible();

  // ---------- 5. Log out ----------
  await page.getByRole('button', { name: /log out|se déconnecter|تسجيل الخروج/i }).click();
  await expect(page).toHaveURL(/\/login$/);

  // ---------- 6. Log back in ----------
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: /^log in$|^se connecter$|^تسجيل الدخول$/i }).click();

  // ---------- 7. Back on dashboard ----------
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole('heading', { name: /welcome back/i })).toBeVisible();
});

test('login with wrong password shows an error', async ({ page }) => {
  await page.goto('/login');

  await page.getByLabel('Email').fill('sara@example.com');
  await page.getByLabel('Password').fill('definitely-wrong-password');
  await page.getByRole('button', { name: /^log in$|^se connecter$|^تسجيل الدخول$/i }).click();

  // Inline error rendered by LoginPage (serverError state)
  await expect(
    page.getByText(/invalid email or password|e-mail ou mot de passe invalide|بريد إلكتروني أو كلمة مرور غير صحيحة/i),
  ).toBeVisible();
});

test('protected /dashboard redirects to /login when not authenticated', async ({
  page,
  context,
}) => {
  // Make sure we're not logged in (clear cookies from any prior test)
  await context.clearCookies();

  await page.goto('/dashboard');
  await expect(page).toHaveURL(/\/login$/);
});