import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import {
  adminApi,
  cleanupFixtures,
  dashboardCounts,
  login,
  profilePayload,
  psql,
  removeUpload,
  requireAdmin,
  seedPaging,
  stamp,
} from './support.js';

const fixtures = path.dirname(fileURLToPath(import.meta.url));
const pixelPath = path.join(fixtures, 'fixtures', 'pixel.png');
const fakePath = path.join(fixtures, 'fixtures', 'fake.png');
const slug = `uat-run-${stamp}`;
const projectTitle = `UAT Project ${stamp}`;
const skillName = `UAT Skill ${stamp}`;
const roleName = `UAT Role ${stamp}`;
const contactSubject = `UAT contact ${stamp}`;

let profileBackup;
let deletedImageUrl = '';
let profileTouched = false;
let profileRestored = false;

test.beforeAll(() => {
  requireAdmin();
  cleanupFixtures();
});

test.afterAll(async () => {
  try {
    if (profileTouched && !profileRestored) {
      const api = await adminApi();
      try {
        if (profileBackup) {
          const restored = await api.put('/api/profile', { data: profilePayload(profileBackup) });
          if (!restored.ok()) throw new Error(await restored.text());
        }
      } finally {
        await api.dispose();
      }
    }
  } finally {
    cleanupFixtures();
    if (deletedImageUrl) removeUpload(deletedImageUrl);
  }
});

test('short password never leaves the login page', async ({ page }) => {
  await page.goto('/admin/login');
  await page.getByLabel('Email').fill(process.env.ADMIN_EMAIL);
  await page.getByLabel('Password').fill('short');
  await page.getByRole('button', { name: 'Login' }).click();
  expect(await page.getByLabel('Password').evaluate((input) => input.validationMessage)).not.toBe('');
  await expect(page).toHaveURL(/\/admin\/login$/);
});

test('wrong password shows a generic error', async ({ page }) => {
  await page.goto('/admin/login');
  await page.getByLabel('Email').fill(process.env.ADMIN_EMAIL);
  await page.getByLabel('Password').fill('not-the-password');
  await page.getByRole('button', { name: 'Login' }).click();
  await expect(page.getByText('Invalid credentials')).toBeVisible();
  await expect(page).toHaveURL(/\/admin\/login$/);
});

test('login stores an httpOnly cookie and opens the dashboard', async ({ page }) => {
  await login(page);
  expect(await page.evaluate(() => localStorage.getItem('token'))).toBeNull();
  const token = (await page.context().cookies()).find((cookie) => cookie.name === 'token');
  expect(token?.httpOnly).toBe(true);
  const counts = await dashboardCounts(page);
  for (const key of ['projects', 'skills', 'experience', 'messages']) {
    expect(Number.isInteger(counts[key])).toBe(true);
  }
});

test('logout ends the session', async ({ page }) => {
  await login(page);
  await page.getByRole('button', { name: 'Log out' }).click();
  await page.waitForURL(/\/admin\/login$/);
  expect((await page.context().cookies()).find((cookie) => cookie.name === 'token')).toBeFalsy();
  await page.goto('/admin/projects');
  await expect(page).toHaveURL(/\/admin\/login$/);
  expect((await page.request.get('/api/auth/me')).status()).toBe(401);
});

test('profile save shows on the home page and can be restored', async ({ page }) => {
  await login(page);
  const current = await page.request.get('/api/profile');
  expect(current.ok()).toBeTruthy();
  profileBackup = (await current.json()).data || null;
  profileTouched = true;

  await page.goto('/admin/profile');
  await expect(page.getByLabel('Full name')).toBeVisible();
  await page.getByLabel('Full name').fill('UAT Owner');
  await page.getByLabel('Title').fill(`UAT Title ${stamp}`);
  await page.getByLabel('Bio').fill('UAT bio for the public homepage acceptance test.');
  await page.getByLabel('Avatar URL').fill('');
  await page.getByLabel('Location').fill('UAT City');
  await page.getByLabel('Email').fill('uat-owner@example.com');
  await page.getByLabel('GitHub').fill('');
  await page.getByLabel('LinkedIn').fill('');
  await page.getByLabel('Website').fill('');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Saved.')).toBeVisible();

  await page.goto('/');
  await expect(page.getByText('Loading…')).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('UAT Owner');
  await expect(page.getByText('UAT City')).toBeVisible();
  await expect(page.getByText('uat-owner@example.com')).toBeVisible();

  if (profileBackup) {
    const restored = await page.request.put('/api/profile', { data: profilePayload(profileBackup) });
    expect(restored.ok()).toBeTruthy();
  } else {
    psql(`DELETE FROM profile WHERE full_name = 'UAT Owner' AND title LIKE 'UAT Title %'`);
  }
  profileRestored = true;

  await page.goto('/');
  await expect(page.getByText('Loading…')).toHaveCount(0);
  if (profileBackup) {
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(profileBackup.full_name);
  } else {
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Portfolio Owner');
  }
  if (!profileBackup?.location?.includes('UAT City')) {
    await expect(page.getByText('UAT City')).toHaveCount(0);
  }
});

test('projects follow draft, publish, duplicate, image, and delete rules', async ({ page }) => {
  test.setTimeout(120_000);
  await login(page);
  const before = await dashboardCounts(page);

  await page.goto('/admin/projects');
  await expect(page.getByText('Loading…')).toHaveCount(0);
  await page.getByLabel('Title').fill(projectTitle);
  await page.getByLabel('Slug').fill(slug);
  await page.getByLabel('Summary').fill('UAT summary for a draft project.');
  await page.getByLabel('Description').fill('UAT description long enough for the project form.');
  await page.getByLabel('Tech stack').fill('playwright, vue');
  await page.getByLabel('Status').selectOption('draft');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Saved.')).toBeVisible();
  await expect(page.locator('li.row', { hasText: projectTitle })).toContainText('draft');
  const drafted = await dashboardCounts(page);
  expect(drafted.projects).toBe(before.projects + 1);

  await page.goto('/projects');
  await expect(page.getByText('Loading…')).toHaveCount(0);
  await expect(page.getByRole('link', { name: new RegExp(projectTitle) })).toHaveCount(0);
  await page.goto(`/projects/${slug}`);
  await expect(page.getByRole('alert')).toHaveText('Project not found');

  await page.goto('/admin/projects');
  await expect(page.getByText('Loading…')).toHaveCount(0);
  await page.locator('li.row', { hasText: projectTitle }).getByRole('button', { name: 'Edit' }).click();
  await expect(page.getByRole('heading', { name: 'Edit project' })).toBeVisible();
  await page.getByLabel('Demo URL').fill('https://example.com/demo');
  await page.getByLabel('Repo URL').fill('https://example.com/repo');
  await page.getByLabel('Status').selectOption('published');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Saved.')).toBeVisible();

  await page.goto('/projects');
  await expect(page.getByText('Loading…')).toHaveCount(0);
  await page.getByRole('link', { name: new RegExp(projectTitle) }).click();
  await expect(page).toHaveURL(new RegExp(`/projects/${slug}$`));
  await expect(page.getByRole('heading', { name: projectTitle })).toBeVisible();
  await expect(page.getByText('playwright · vue')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Demo' })).toHaveAttribute('href', 'https://example.com/demo');
  await expect(page.getByRole('link', { name: 'Repository' })).toHaveAttribute('href', 'https://example.com/repo');
  await page.goto('/');
  await expect(page.getByText('Loading…')).toHaveCount(0);
  await expect(page.getByRole('link', { name: new RegExp(projectTitle) })).toBeVisible();

  await page.goto('/admin/projects');
  await expect(page.getByText('Loading…')).toHaveCount(0);
  await page.getByLabel('Title').fill(`${projectTitle} copy`);
  await page.getByLabel('Slug').fill(slug);
  await page.getByLabel('Summary').fill('UAT summary for a duplicate slug.');
  await page.getByLabel('Description').fill('UAT description for the duplicate slug attempt.');
  await page.getByLabel('Tech stack').fill('vue');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('alert')).toHaveText('That slug is already used.');

  const row = page.locator('li.row', { hasText: projectTitle });
  await row.getByRole('button', { name: 'Edit' }).click();
  await page.getByLabel('Image').setInputFiles(fakePath);
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('alert')).toHaveText('The project was saved, but the image was rejected.');

  await page.getByLabel('Image').setInputFiles(pixelPath);
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Saved.')).toBeVisible();
  await page.goto(`/projects/${slug}`);
  await expect(page.getByText('Loading…')).toHaveCount(0);
  const image = page.locator('article img');
  await expect(image).toBeVisible();
  const src = await image.getAttribute('src');
  expect(src).toMatch(/^\/uploads\//);

  await page.goto('/admin/projects');
  await expect(page.getByText('Loading…')).toHaveCount(0);
  const savedRow = page.locator('li.row', { hasText: projectTitle });
  page.once('dialog', (dialog) => dialog.dismiss());
  await savedRow.getByRole('button', { name: 'Delete' }).click();
  await expect(savedRow).toBeVisible();
  page.once('dialog', (dialog) => dialog.accept());
  await savedRow.getByRole('button', { name: 'Delete' }).click();
  await expect(page.locator('li.row', { hasText: projectTitle })).toHaveCount(0);
  await page.goto(`/projects/${slug}`);
  await expect(page.getByRole('alert')).toHaveText('Project not found');

  const after = await dashboardCounts(page);
  expect(after.projects).toBe(before.projects);
  deletedImageUrl = src;
});

test('deleting a project removes its uploaded image', async ({ page }) => {
  test.skip(!deletedImageUrl, 'project journey did not upload an image');
  const leftover = await page.request.get(deletedImageUrl);
  expect(leftover.status()).toBe(404);
});

test('skills can be created, shown publicly, edited, and deleted', async ({ page }) => {
  await login(page);
  const before = await dashboardCounts(page);

  await page.goto('/admin/skills');
  await expect(page.getByText('Loading…')).toHaveCount(0);
  await page.getByLabel('Name').fill(skillName);
  await page.getByLabel('Category').fill('UAT');
  await page.getByLabel('Level').selectOption('4');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Saved.')).toBeVisible();
  await expect(page.locator('li.row', { hasText: skillName })).toContainText('level 4');
  const created = await dashboardCounts(page);
  expect(created.skills).toBe(before.skills + 1);

  await page.goto('/');
  await expect(page.getByText('Loading…')).toHaveCount(0);
  await expect(page.getByText(skillName)).toBeVisible();

  await page.goto('/admin/skills');
  await expect(page.getByText('Loading…')).toHaveCount(0);
  const skillRow = page.locator('li.row', { hasText: skillName });
  await skillRow.getByRole('button', { name: 'Edit' }).click();
  await expect(page.getByRole('heading', { name: 'Edit skill' })).toBeVisible();
  await page.getByLabel('Name').fill(`${skillName} edited`);
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Saved.')).toBeVisible();

  const edited = page.locator('li.row', { hasText: `${skillName} edited` });
  page.once('dialog', (dialog) => dialog.dismiss());
  await edited.getByRole('button', { name: 'Delete' }).click();
  await expect(edited).toBeVisible();
  page.once('dialog', (dialog) => dialog.accept());
  await edited.getByRole('button', { name: 'Delete' }).click();
  await expect(page.locator('li.row', { hasText: skillName })).toHaveCount(0);

  await page.goto('/');
  await expect(page.getByText('Loading…')).toHaveCount(0);
  await expect(page.getByText(skillName)).toHaveCount(0);
  const after = await dashboardCounts(page);
  expect(after.skills).toBe(before.skills);
});

test('experience rejects an end date before the start date', async ({ page }) => {
  await login(page);
  const before = await dashboardCounts(page);

  await page.goto('/admin/experience');
  await expect(page.getByText('Loading…')).toHaveCount(0);
  await page.getByLabel('Company').fill('UAT Labs');
  await page.getByLabel('Role').fill(roleName);
  await page.getByLabel('Start date').fill('2024-06-01');
  await page.getByLabel('End date').fill('2020-01-01');
  await page.getByLabel('Description').fill('UAT experience that should be rejected.');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('alert')).toHaveText('Could not save this experience. Check the dates and try again.');
  await expect(page.locator('li.row', { hasText: roleName })).toHaveCount(0);

  await page.getByLabel('End date').fill('2024-12-01');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Saved.')).toBeVisible();
  await expect(page.locator('li.row', { hasText: roleName })).toContainText('UAT Labs');
  const created = await dashboardCounts(page);
  expect(created.experience).toBe(before.experience + 1);

  await page.goto('/');
  await expect(page.getByText('Loading…')).toHaveCount(0);
  await expect(page.getByText(roleName)).toBeVisible();

  await page.goto('/admin/experience');
  await expect(page.getByText('Loading…')).toHaveCount(0);
  const row = page.locator('li.row', { hasText: roleName });
  page.once('dialog', (dialog) => dialog.accept());
  await row.getByRole('button', { name: 'Delete' }).click();
  await expect(page.locator('li.row', { hasText: roleName })).toHaveCount(0);
  const after = await dashboardCounts(page);
  expect(after.experience).toBe(before.experience);
});

test('contact message is stored, edited, paged, and marked read', async ({ page }) => {
  test.setTimeout(120_000);
  await login(page);
  const before = await dashboardCounts(page);

  await page.goto('/contact');
  await page.getByLabel('Name').fill('UAT Sender');
  await page.getByLabel('Email').fill('uat-sender@example.com');
  await page.getByLabel('Subject').fill(contactSubject);
  await page.getByLabel('Message').fill('too short');
  await page.getByRole('button', { name: 'Send' }).click();
  expect(await page.getByLabel('Message').evaluate((input) => input.validationMessage)).not.toBe('');
  await expect(page.getByRole('status')).toHaveCount(0);

  await page.getByLabel('Message').fill('This UAT note is long enough to be accepted.');
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(page.getByRole('status')).toHaveText('Message sent. Thank you.');

  const unread = await dashboardCounts(page);
  expect(unread.messages).toBe(before.messages + 1);

  await page.goto('/admin/messages');
  await expect(page.getByText('Loading…')).toHaveCount(0);
  const incoming = page.locator('li.row', { hasText: contactSubject });
  await expect(incoming).toContainText('Unread');
  await incoming.getByRole('button', { name: 'Edit' }).click();
  await expect(page.getByRole('heading', { name: 'Edit message' })).toBeVisible();
  await page.getByLabel('Subject').fill(`${contactSubject} edited`);
  await page.getByRole('checkbox', { name: 'Mark as read' }).check();
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Saved.')).toBeVisible();
  const edited = page.locator('li.row', { hasText: `${contactSubject} edited` });
  await expect(edited).toContainText('Read');

  const read = await dashboardCounts(page);
  expect(read.messages).toBe(before.messages);

  seedPaging(stamp);
  await page.goto('/admin/messages');
  await expect(page.getByText('Loading…')).toHaveCount(0);
  const pager = page.getByRole('navigation', { name: 'Message pages' });
  await expect(pager.getByRole('button', { name: 'Previous' })).toBeDisabled();
  await expect(pager.getByRole('button', { name: 'Next' })).toBeEnabled();
  await expect(pager).toContainText('Page 1 of');
  await pager.getByRole('button', { name: 'Next' }).click();
  await expect(pager).toContainText('Page 2 of');
  await expect(pager.getByRole('button', { name: 'Previous' })).toBeEnabled();
  await pager.getByRole('button', { name: 'Previous' }).click();
  await expect(pager).toContainText('Page 1 of');
});
