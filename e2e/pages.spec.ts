// The other pages: home while generation is off, /report with no eval run, /method, and an unknown guide.
import { expect, test } from '@playwright/test';

test('home says live generation is not switched on yet and shows no broken widget', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await expect(page.getByRole('status').filter({ hasText: 'not switched on yet' })).toBeVisible();
  await expect(page.locator('#library-caption')).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
  // With no site key there is no bot check to render: no empty widget box, no challenge frame.
  await expect(page.locator('.turnstile')).toHaveCount(0);
  await expect(page.locator('iframe')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('/report shows "No data" and no made-up number', async ({ page }) => {
  await page.goto('/report');
  await expect(page.getByRole('heading', { level: 1, name: 'Verification report' })).toBeVisible();
  const headline = page.locator('.headline');
  await expect(headline).toContainText('no eval run is recorded yet');
  await expect(headline).toContainText('Eval run date: No data. Spent: No data. Retries: No data. Split votes: No data.');
  await expect(headline).not.toContainText('USD');
  await expect(page.getByText('No data: the criteria are checked when an eval run is recorded.')).toBeVisible();
  await expect(page.getByText('No eval rows yet.')).toBeVisible();
  await expect(page.locator('table')).toHaveCount(0);
  await expect(page.locator('.fake-run')).toHaveCount(0);
});

test('/method loads', async ({ page }) => {
  await page.goto('/method');
  await expect(page.getByRole('heading', { level: 1, name: 'How these guides are made' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Evidence levels' })).toBeVisible();
});

test('an unknown guide shows the not-found message', async ({ page }) => {
  await page.goto('/g/no-such-app-e2e');
  await expect(page.getByRole('alert')).toHaveText('There is no guide for that app yet.');
});
