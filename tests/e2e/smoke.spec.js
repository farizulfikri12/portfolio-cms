import { expect, test } from '@playwright/test';
import { apiURL } from './support.js';

test('api health and readiness', async ({ request }) => {
  const health = await request.get(`${apiURL}/healthz`);
  expect(health.status()).toBe(200);
  expect(await health.json()).toEqual({ status: 'ok' });

  const ready = await request.get(`${apiURL}/readyz`);
  expect(ready.status()).toBe(200);
  expect(await ready.json()).toEqual({ status: 'ready' });
});

test('public api answers', async ({ request }) => {
  for (const path of ['/api/profile', '/api/projects', '/api/skills', '/api/experience']) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    const body = await response.json();
    expect(body).toHaveProperty('data');
  }

  const missing = await request.get('/api/projects/missing-uat-page');
  expect(missing.status()).toBe(404);

  const dashboard = await request.get('/api/admin/dashboard');
  expect(dashboard.status()).toBe(401);
});

test('home, projects, and contact open', async ({ page }) => {
  const home = await page.goto('/');
  expect(home.status()).toBe(200);
  await expect(page.getByText('Loading…')).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Selected work' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Skills' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Experience' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Start a conversation.' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Skip to content' })).toHaveAttribute('href', '#content');

  await page.getByRole('link', { name: 'View projects' }).click();
  await expect(page).toHaveURL(/\/projects$/);
  await expect(page.getByRole('heading', { name: 'Projects' })).toBeVisible();

  await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Contact' }).click();
  await expect(page).toHaveURL(/\/contact$/);
  await expect(page.getByRole('heading', { name: 'Contact' })).toBeVisible();
  await expect(page.getByLabel('Name')).toBeVisible();
  await expect(page.getByLabel('Email')).toBeVisible();
  await expect(page.getByLabel('Subject')).toBeVisible();
  await expect(page.getByLabel('Message')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Send' })).toBeVisible();

  await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Home' }).click();
  await expect(page).toHaveURL(/\/$/);
});

test('unknown project shows not found', async ({ page }) => {
  await page.goto('/projects/missing-uat-page');
  await expect(page.getByRole('alert')).toHaveText('Project not found');
});

test('home stays readable in a narrow window', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByText('Loading…')).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Primary' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'View projects' })).toBeVisible();
});

test('admin pages without a session return to login', async ({ page }) => {
  await page.goto('/admin/messages');
  await expect(page).toHaveURL(/\/admin\/login$/);
  await expect(page.getByRole('heading', { name: 'Admin Login' })).toBeVisible();
  await expect(page.getByLabel('Email')).toBeVisible();
  await expect(page.getByLabel('Password')).toBeVisible();
});
