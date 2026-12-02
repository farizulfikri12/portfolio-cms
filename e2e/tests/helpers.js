const { expect } = require('@playwright/test');
const { execFileSync } = require('node:child_process');
const path = require('node:path');

const repoRoot = path.resolve(__dirname, '../..');
const apiOrigin = process.env.API_ORIGIN || 'http://127.0.0.1:4000';
const admin = {
  email: process.env.ADMIN_EMAIL || 'admin@example.com',
  password: process.env.ADMIN_PASSWORD || 'Portfolio123',
};

async function login(page) {
  await page.goto('/admin/login');
  await page.getByLabel('Email').fill(admin.email);
  await page.getByLabel('Password').fill(admin.password);
  await page.getByRole('button', { name: 'Login' }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole('heading', { name: 'Dashboard', level: 1 })).toBeVisible();
}

async function readProfile(page) {
  const response = await page.request.get('/api/profile');
  expect(response.ok()).toBeTruthy();
  const body = await response.json();
  return body.data || null;
}

async function saveProfile(page, profile) {
  await page.goto('/admin/profile');
  await expect(page.getByLabel('Full name')).toBeVisible();
  await page.getByLabel('Full name').fill(profile.full_name || '');
  await page.getByLabel('Title').fill(profile.title || '');
  await page.getByLabel('Bio').fill(profile.bio || '');
  await page.getByLabel('Avatar URL').fill(profile.avatar_url || '');
  await page.getByLabel('Location').fill(profile.location || '');
  await page.getByLabel('Email').fill(profile.email || '');
  await page.getByLabel('GitHub').fill(profile.github_url || '');
  await page.getByLabel('LinkedIn').fill(profile.linkedin_url || '');
  await page.getByLabel('Website').fill(profile.website_url || '');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Saved.', { exact: true })).toBeVisible();
}

async function unreadCount(page) {
  await page.goto('/admin');
  const card = page.getByRole('link', { name: /Unread Messages/ });
  await expect(card).toBeVisible();
  const text = await card.innerText();
  const match = text.match(/(\d+)/);
  if (!match) throw new Error('Unread count missing');
  return Number(match[1]);
}

function psql(sql) {
  execFileSync(
    'docker',
    ['compose', 'exec', '-T', 'db', 'psql', '-U', 'postgres', '-d', 'portfolio', '-v', 'ON_ERROR_STOP=1', '-c', sql],
    { cwd: repoRoot, stdio: 'pipe' }
  );
}

module.exports = {
  apiOrigin,
  admin,
  repoRoot,
  login,
  readProfile,
  saveProfile,
  unreadCount,
  psql,
};
