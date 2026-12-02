import { execFileSync } from 'node:child_process';
import { expect, request as playwrightRequest } from '@playwright/test';

export const baseURL = process.env.BASE_URL || 'http://localhost:8080';
export const apiURL = process.env.API_URL || 'http://127.0.0.1:4000';
export const stamp = String(Date.now());

export function requireAdmin() {
  if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
    throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD before running UAT');
  }
}

export async function login(page) {
  requireAdmin();
  await page.goto('/admin/login');
  await page.getByLabel('Email').fill(process.env.ADMIN_EMAIL);
  await page.getByLabel('Password').fill(process.env.ADMIN_PASSWORD);
  await page.getByRole('button', { name: 'Login' }).click();
  const opened = await page.waitForURL(/\/admin$/, { timeout: 10_000 }).then(() => true).catch(() => false);
  if (!opened) {
    const message = (await page.locator('.err').textContent().catch(() => ''))?.trim() || 'no error shown';
    throw new Error(`Login did not open the dashboard (${message})`);
  }
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
}

export async function dashboardCounts(page) {
  await page.goto('/admin');
  const body = await page.evaluate(async () => {
    const response = await fetch('/api/admin/dashboard', { credentials: 'include' });
    if (!response.ok) throw new Error(`dashboard ${response.status}`);
    return response.json();
  });
  const counts = {
    projects: Number(body.data.projects),
    skills: Number(body.data.skills),
    experience: Number(body.data.experience),
    messages: Number(body.data.unreadMessages),
  };
  const projectsCard = page.locator('a.card').filter({
    has: page.getByRole('heading', { name: 'Projects', exact: true }),
  });
  await expect(projectsCard.locator('p')).toHaveText(String(counts.projects));
  const messagesCard = page.locator('a.card').filter({
    has: page.getByRole('heading', { name: 'Unread Messages', exact: true }),
  });
  await expect(messagesCard.locator('p')).toHaveText(String(counts.messages));
  return counts;
}

export function profilePayload(row) {
  return {
    full_name: row.full_name,
    title: row.title,
    bio: row.bio,
    avatar_url: row.avatar_url || '',
    location: row.location || '',
    email: row.email || '',
    github_url: row.github_url || '',
    linkedin_url: row.linkedin_url || '',
    website_url: row.website_url || '',
  };
}

export function psql(sql) {
  const container = process.env.DB_CONTAINER || 'portfolio-cms-db-1';
  try {
    return execFileSync('docker', [
      'exec', '-i', container,
      'psql', '-U', 'postgres', '-d', 'portfolio', '-v', 'ON_ERROR_STOP=1', '-c', sql,
    ], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (error) {
    const detail = error.stderr?.toString() || error.message;
    throw new Error(`Database command failed: ${detail}`);
  }
}

export function removeUpload(urlPath) {
  const name = String(urlPath || '').split('/').pop();
  if (!/^[A-Za-z0-9._-]+$/.test(name)) return;
  try {
    execFileSync('docker', [
      'exec', process.env.API_CONTAINER || 'portfolio-cms-api-1',
      'rm', '-f', `/app/apps/api/uploads/${name}`,
    ], { stdio: 'ignore' });
  } catch {
    // The acceptance check already recorded whether the file was still served.
  }
}

export function cleanupFixtures() {
  psql(`
    DELETE FROM projects WHERE slug LIKE 'uat-run-%';
    DELETE FROM skills WHERE name LIKE 'UAT Skill %';
    DELETE FROM experience WHERE role LIKE 'UAT Role %';
    DELETE FROM contact_messages
      WHERE subject LIKE 'UAT contact %'
         OR subject LIKE 'UAT-PAGING-%'
         OR name = 'UAT Page';
    DELETE FROM profile WHERE full_name = 'UAT Owner' AND title LIKE 'UAT Title %';
  `);
}

export function seedPaging(runId) {
  psql(`
    INSERT INTO contact_messages (name, email, subject, message)
    SELECT 'UAT Page', 'uat-page@example.com', 'UAT-PAGING-${runId}-' || g::text,
           'Paging fixture message for the inbox test.'
    FROM generate_series(1, 11) AS g;
  `);
}

export async function adminApi() {
  requireAdmin();
  const api = await playwrightRequest.newContext({ baseURL });
  const login = await api.post('/api/auth/login', {
    data: { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD },
  });
  if (!login.ok()) {
    await api.dispose();
    throw new Error(`Admin login for cleanup failed: ${login.status()}`);
  }
  return api;
}
