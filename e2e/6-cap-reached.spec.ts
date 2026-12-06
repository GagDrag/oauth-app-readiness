// Spec 6, cap reached. Runs only with E2E_LIVE=1, after the site was redeployed with the cap at 0:
//   npx wrangler deploy --var DAILY_SPEND_CAP_USD:0
// Afterwards redeploy normally (npm run deploy) and check that GET /api/status says "open" again (docs/e2e.md).
import { expect, test } from '@playwright/test';

test.skip(!process.env.E2E_LIVE, 'needs a redeploy with the cap at 0; set E2E_LIVE=1 to run it');

test('the paused message shows and a cached guide still loads', async ({ page, request }, info) => {
  test.skip(info.project.name !== 'desktop-1280', 'run once, at 1280 x 720');
  const status = await (await request.get('/api/status')).json();
  expect(status.generation).toBe('paused');

  await page.goto('/');
  await expect(page.getByRole('status').filter({ hasText: 'New guides are paused' })).toContainText('Guides in the library still load.');
  await page.screenshot({ path: info.outputPath('paused-home.png') });

  await page.goto('/g/github');
  await expect(page.locator('section.verdict')).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
});
