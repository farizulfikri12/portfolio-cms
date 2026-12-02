const { test, expect } = require('@playwright/test');
const { apiOrigin } = require('./helpers');

const adminPaths = [
  '/admin',
  '/admin/profile',
  '/admin/projects',
  '/admin/skills',
  '/admin/experience',
  '/admin/messages',
];

test('API hidup dan database siap', async ({ request }) => {
  const health = await request.get(`${apiOrigin}/healthz`);
  expect(health.status()).toBe(200);
  expect(await health.json()).toEqual({ status: 'ok' });

  const ready = await request.get(`${apiOrigin}/readyz`);
  expect(ready.status()).toBe(200);
  expect(await ready.json()).toEqual({ status: 'ready' });
});

test('beranda tampil dan menu publik berjalan', async ({ page }) => {
  const response = await page.goto('/');
  expect(response.status()).toBe(200);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByText('Could not load the portfolio.')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Selected work' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Skills' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Experience' })).toBeVisible();

  const nav = page.getByRole('navigation', { name: 'Primary' });
  await page.getByRole('link', { name: 'View projects' }).click();
  await expect(page).toHaveURL(/\/projects$/);
  await expect(page.getByRole('heading', { name: 'Projects', level: 1 })).toBeVisible();
  await expect(page.getByText('Could not load projects.')).toHaveCount(0);

  await nav.getByRole('link', { name: 'Contact' }).click();
  await expect(page).toHaveURL(/\/contact$/);
  await expect(page.getByRole('heading', { name: 'Contact', level: 1 })).toBeVisible();

  await nav.getByRole('link', { name: 'Home' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});

test('formulir contact ada dan pesan pendek ditolak browser', async ({ page }) => {
  await page.goto('/contact');
  await page.getByLabel('Name').fill('UAT');
  await page.getByLabel('Email').fill('cek@example.com');
  await page.getByLabel('Subject').fill('Cek');
  const message = page.getByLabel('Message');
  await message.fill('pendek');
  await page.getByRole('button', { name: 'Send' }).click();
  expect(await message.evaluate((el) => el.validity.tooShort)).toBe(true);
  await expect(page.getByText('Message sent. Thank you.')).toHaveCount(0);
});

test('halaman admin tanpa sesi kembali ke login', async ({ page }) => {
  for (const path of adminPaths) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/admin\/login$/);
    await expect(page.getByRole('heading', { name: 'Admin Login' })).toBeVisible();
  }
});

test('API admin menolak tanpa sesi', async ({ request }) => {
  const response = await request.get('/api/admin/dashboard');
  expect(response.status()).toBe(401);
});

test('proyek yang tidak ada menampilkan pesan', async ({ page }) => {
  await page.goto('/projects/tidak-ada-sama-sekali');
  await expect(page.getByRole('alert')).toBeVisible();
});
