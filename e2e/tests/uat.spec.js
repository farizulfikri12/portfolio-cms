const { test, expect } = require('@playwright/test');
const { admin, login, readProfile, saveProfile, unreadCount, psql } = require('./helpers');

const stamp = `uat${Date.now().toString(36)}`;
const projectTitle = `Project ${stamp}`;
const skillName = `UAT${stamp}`;
const roleName = `UAT${stamp}`;
const sender = `UAT ${stamp}`;
const senderEmail = `${stamp}@example.com`;

let originalProfile = null;
let profileCreated = false;

test.describe.configure({ mode: 'serial' });

function quote(value) {
  if (value === null || value === undefined || value === '') return 'NULL';
  return `'${String(value).replace(/'/g, "''")}'`;
}

test.afterAll(() => {
  psql(`DELETE FROM projects WHERE slug = '${stamp}'`);
  psql(`DELETE FROM skills WHERE name LIKE 'UAT${stamp}%'`);
  psql(`DELETE FROM experience WHERE role LIKE 'UAT${stamp}%'`);
  psql(`DELETE FROM contact_messages WHERE email = '${senderEmail}'`);
  if (originalProfile) {
    psql(`UPDATE profile SET full_name=${quote(originalProfile.full_name)}, title=${quote(originalProfile.title)}, bio=${quote(originalProfile.bio)}, avatar_url=${quote(originalProfile.avatar_url)}, location=${quote(originalProfile.location)}, email=${quote(originalProfile.email)}, github_url=${quote(originalProfile.github_url)}, linkedin_url=${quote(originalProfile.linkedin_url)}, website_url=${quote(originalProfile.website_url)}, updated_at=now()`);
  } else if (profileCreated) {
    psql('DELETE FROM profile');
  }
});

test('login salah ditolak, lalu masuk ke dashboard', async ({ page }) => {
  await page.goto('/admin/login');
  await page.getByLabel('Email').fill(admin.email);
  await page.getByLabel('Password').fill('salah-sekali');
  await page.getByRole('button', { name: 'Login' }).click();
  await expect(page.getByText('Invalid credentials')).toBeVisible();

  await page.getByLabel('Password').fill(admin.password);
  await page.getByRole('button', { name: 'Login' }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole('heading', { name: 'Dashboard', level: 1 })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Projects', level: 3 })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Skills', level: 3 })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Experience', level: 3 })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Unread Messages', level: 3 })).toBeVisible();
});

test.describe('penerimaan admin dan situs publik', () => {
  test.beforeEach(async ({ page }) => {
    page.on('dialog', (dialog) => dialog.accept());
    await login(page);
  });

  test('menu admin membuka setiap layar', async ({ page }) => {
    const nav = page.getByRole('navigation', { name: 'Admin' });
    const screens = [
      ['Profile', 'Profile'],
      ['Projects', 'Projects'],
      ['Skills', 'Skills'],
      ['Experience', 'Experience'],
      ['Messages', 'Messages'],
      ['Dashboard', 'Dashboard'],
    ];
    for (const [link, heading] of screens) {
      await nav.getByRole('link', { name: link }).click();
      await expect(page.getByRole('heading', { name: heading, level: 1 })).toBeVisible();
    }
  });

  test('profil tersimpan tampil di beranda, lalu dikembalikan', async ({ page }) => {
    originalProfile = await readProfile(page);
    const draft = {
      full_name: `UAT ${stamp}`,
      title: 'UAT Title',
      bio: `Bio uji ${stamp} untuk penerimaan situs.`,
      avatar_url: '',
      location: 'UAT City',
      email: `owner-${stamp}@example.com`,
      github_url: '',
      linkedin_url: '',
      website_url: '',
    };
    try {
      await saveProfile(page, draft);
      profileCreated = !originalProfile;
      await page.goto('/');
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(draft.full_name);
      await expect(page.getByText(draft.bio)).toBeVisible();
      await expect(page.getByText('UAT City')).toBeVisible();
    } finally {
      if (originalProfile) await saveProfile(page, originalProfile);
    }
  });

  test('proyek draf tersembunyi, lalu terbit, bergambar, dan terhapus', async ({ page }) => {
    await page.goto('/admin/projects');
    await expect(page.getByRole('heading', { name: 'New project' })).toBeVisible();
    await page.getByLabel('Title').fill(projectTitle);
    await page.getByLabel('Slug').fill(stamp);
    await page.getByLabel('Summary').fill('Ringkasan proyek uji penerimaan.');
    await page.getByLabel('Description').fill('Deskripsi proyek uji yang cukup panjang untuk lolos validasi.');
    await page.getByLabel('Tech stack').fill('vue, node');
    await page.getByLabel('Demo URL').fill('https://example.com/demo');
    await page.getByLabel('Repo URL').fill('https://example.com/repo');
    await page.getByLabel('Status').selectOption('draft');
    await page.getByLabel('Sort order').fill('0');
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('Saved.', { exact: true })).toBeVisible();
    await expect(page.locator('li.row', { hasText: projectTitle })).toBeVisible();

    await page.goto('/projects');
    const content = page.locator('#content');
    await expect(content.getByRole('heading', { name: 'Projects', level: 1 })).toBeVisible();
    await expect(content.getByText('Loading…')).toHaveCount(0);
    await expect(content.getByText(projectTitle, { exact: true })).toHaveCount(0);

    await page.goto('/admin/projects');
    await page.locator('li.row', { hasText: projectTitle }).getByRole('button', { name: 'Edit' }).click();
    await expect(page.getByRole('heading', { name: 'Edit project' })).toBeVisible();
    await page.getByLabel('Status').selectOption('published');
    await page.getByLabel('Image').setInputFiles({
      name: 'pixel.png',
      mimeType: 'image/png',
      buffer: Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
        'base64'
      ),
    });
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('Saved.', { exact: true })).toBeVisible();
    await expect(page.getByText('the image was rejected')).toHaveCount(0);

    await page.goto('/');
    await expect(page.locator('#content').getByRole('link', { name: new RegExp(projectTitle) })).toBeVisible();
    await page.goto(`/projects/${stamp}`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(projectTitle);
    await expect(page.getByRole('link', { name: 'Demo' })).toHaveAttribute('href', 'https://example.com/demo');
    await expect(page.getByRole('link', { name: 'Repository' })).toHaveAttribute('href', 'https://example.com/repo');
    await expect(page.locator('article img')).toBeVisible();
    await page.getByRole('link', { name: 'All projects' }).click();
    await expect(page).toHaveURL(/\/projects$/);
    await expect(page.locator('#content').getByRole('link', { name: new RegExp(projectTitle) })).toBeVisible();

    await page.goto('/admin/projects');
    const row = page.locator('li.row', { hasText: projectTitle });
    await row.getByRole('button', { name: 'Delete' }).click();
    await expect(row).toHaveCount(0);
    await page.goto('/projects');
    await expect(page.locator('#content').getByText('Loading…')).toHaveCount(0);
    await expect(page.locator('#content').getByText(projectTitle, { exact: true })).toHaveCount(0);
  });

  test('skill dibuat, tampil di beranda, diubah, lalu dihapus', async ({ page }) => {
    await page.goto('/admin/skills');
    await page.getByLabel('Name').fill(skillName);
    await page.getByLabel('Category').fill('UAT');
    await page.getByLabel('Level').selectOption('4');
    await page.getByLabel('Sort order').fill('0');
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('Saved.', { exact: true })).toBeVisible();
    await expect(page.locator('li.row', { hasText: skillName })).toBeVisible();

    await page.goto('/');
    await expect(page.locator('#content').getByRole('heading', { name: 'Skills' })).toBeVisible();
    await expect(page.locator('#content').getByText(skillName, { exact: true })).toBeVisible();

    await page.goto('/admin/skills');
    await page.locator('li.row', { hasText: skillName }).getByRole('button', { name: 'Edit' }).click();
    await expect(page.getByRole('heading', { name: 'Edit skill' })).toBeVisible();
    const renamed = `${skillName}x`;
    await page.getByLabel('Name').fill(renamed);
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('Saved.', { exact: true })).toBeVisible();
    await expect(page.locator('li.row', { hasText: renamed })).toBeVisible();

    await page.goto('/');
    await expect(page.locator('#content').getByText(renamed, { exact: true })).toBeVisible();

    await page.goto('/admin/skills');
    const row = page.locator('li.row', { hasText: renamed });
    await row.getByRole('button', { name: 'Delete' }).click();
    await expect(row).toHaveCount(0);
    await page.goto('/');
    await expect(page.locator('#content').getByText(renamed, { exact: true })).toHaveCount(0);
  });

  test('tanggal pengalaman yang terbalik ditolak, yang benar tampil lalu dihapus', async ({ page }) => {
    await page.goto('/admin/experience');
    await page.getByLabel('Company').fill('UAT Co');
    await page.getByLabel('Role').fill(roleName);
    await page.getByLabel('Start date').fill('2021-06-01');
    await page.getByLabel('End date').fill('2020-01-01');
    await page.getByLabel('Description').fill('Percobaan tanggal terbalik.');
    await page.getByLabel('Sort order').fill('0');
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('Could not save this experience. Check the dates and try again.')).toBeVisible();

    await page.getByLabel('End date').fill('2022-01-01');
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('Saved.', { exact: true })).toBeVisible();
    await expect(page.locator('li.row', { hasText: roleName })).toBeVisible();

    await page.goto('/');
    await expect(page.locator('#content').getByRole('heading', { name: 'Experience' })).toBeVisible();
    await expect(page.locator('#content').getByText(roleName, { exact: true })).toBeVisible();

    await page.goto('/admin/experience');
    const row = page.locator('li.row', { hasText: roleName });
    await row.getByRole('button', { name: 'Delete' }).click();
    await expect(row).toHaveCount(0);
    await page.goto('/');
    await expect(page.locator('#content').getByText(roleName, { exact: true })).toHaveCount(0);
  });

  test('pesan contact masuk ke daftar, bisa diubah, dan mengubah angka belum dibaca', async ({ page }) => {
    const before = await unreadCount(page);
    await page.goto('/contact');
    await page.getByLabel('Name').fill(sender);
    await page.getByLabel('Email').fill(senderEmail);
    await page.getByLabel('Subject').fill(`Subjek ${stamp}`);
    await page.getByLabel('Message').fill('Ini pesan uji penerimaan yang cukup panjang.');
    await page.getByRole('button', { name: 'Send' }).click();
    await expect(page.getByText('Message sent. Thank you.')).toBeVisible();

    expect(await unreadCount(page)).toBe(before + 1);

    await page.goto('/admin/messages');
    const row = page.locator('li.row', { hasText: sender });
    await expect(row).toBeVisible();
    await expect(row.getByText('Unread', { exact: true })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Message pages' })).toContainText(/Page 1 of \d+/);
    const next = page.getByRole('button', { name: 'Next' });
    if (await next.isEnabled()) {
      await next.click();
      await expect(page.getByRole('navigation', { name: 'Message pages' })).toContainText(/Page 2 of/);
      await page.getByRole('button', { name: 'Previous' }).click();
      await expect(page.getByRole('navigation', { name: 'Message pages' })).toContainText(/Page 1 of/);
    }

    await row.getByRole('button', { name: 'Edit' }).click();
    await expect(page.getByRole('heading', { name: 'Edit message' })).toBeVisible();
    await page.getByLabel('Subject').fill(`Diubah ${stamp}`);
    await page.getByLabel('Mark as read').check();
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('Saved.', { exact: true })).toBeVisible();
    await expect(row.getByText(`Diubah ${stamp}`)).toBeVisible();
    await expect(row.getByText('Read', { exact: true })).toBeVisible();

    expect(await unreadCount(page)).toBe(before);
  });

  test('keluar mengakhiri sesi', async ({ page }) => {
    await page.getByRole('button', { name: 'Log out' }).click();
    await expect(page).toHaveURL(/\/admin\/login$/);
    await page.goto('/admin/messages');
    await expect(page).toHaveURL(/\/admin\/login$/);
  });
});
