import { defineConfig } from '@playwright/test';

// Browser tests against a deployed site (ticket T21). BASE_URL picks the site; the default is the live workers.dev URL.
export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  retries: 0,
  // One worker: the copy tests read the clipboard, which parallel tests could overwrite.
  workers: 1,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  outputDir: 'test-results',
  use: {
    baseURL: process.env.BASE_URL ?? 'https://oauth-app-readiness.ojassuniljoshi.workers.dev',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'phone-360', use: { viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true } },
    { name: 'desktop-1280', use: { viewport: { width: 1280, height: 720 } } },
  ],
});
