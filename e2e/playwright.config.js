const { defineConfig, devices } = require('@playwright/test');

const baseURL = process.env.BASE_URL || 'http://127.0.0.1:8080';

module.exports = defineConfig({
  testDir: './tests',
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  outputDir: 'test-results',
  use: {
    baseURL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'smoke-desktop', testMatch: /smoke\.spec\.js/, use: { ...devices['Desktop Chrome'] } },
    { name: 'smoke-mobile', testMatch: /smoke\.spec\.js/, use: { ...devices['Pixel 5'] } },
    { name: 'uat', testMatch: /uat\.spec\.js/, timeout: 90_000, use: { ...devices['Desktop Chrome'] } },
  ],
});
