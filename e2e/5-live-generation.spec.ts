// Spec 5, live generation of one app outside the library. Costs about 0.40 USD, so it runs only with E2E_LIVE=1.
// Turnstile runs in managed mode: this uses real Chrome, headed. If the check asks for a click, a human clicks it in the open window.
import { expect, test } from '@playwright/test';

const APP = process.env.E2E_APP ?? 'Basecamp'; // must have no guide yet, or the site serves the cached one; all 87 apps on data/batch/list.json have one since the batch, so pick an app outside the list
const GUIDE_TARGET_MS = 90_000; // the latency target from docs/measurements/t00.md and spec section 10
const FINAL = /^(confirmed|downgraded|disputed|could not re-check)$/;

test.skip(!process.env.E2E_LIVE, 'live generation costs money; set E2E_LIVE=1 to run it');
test.use({ channel: 'chrome', headless: false });

test(`live generation of ${APP}`, async ({ page, request }, info) => {
  test.skip(info.project.name !== 'desktop-1280', 'run once, at 1280 x 720');
  test.setTimeout(10 * 60_000);
  // An app with a guide is served from the cache and no run starts, so the progress checks below would fail with no clear reason.
  const slug = APP.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  const guides = (await (await request.get('/api/guides')).json()) as { slug: string; app: string }[];
  const exists = guides.some((g) => g.slug === slug || g.app.toLowerCase() === APP.toLowerCase());
  test.skip(exists, `${APP} already has a guide, so no run would start; set E2E_APP to an app with no guide`);
  await page.goto('/');
  await page.getByLabel('App name or URL').fill(APP);
  // Submit until the bot check has a token; a challenge that needs a click waits up to 2 minutes for a human.
  await expect(async () => {
    if (!page.url().includes('/new')) await page.getByRole('button', { name: 'Get the guide' }).click();
    expect(page.url()).toContain('/new?q=');
  }).toPass({ timeout: 120_000, intervals: [2_000] });
  const started = Date.now();

  await expect(page.locator('.live-status, .timeline li').first(), 'first progress within 5 s').toBeVisible({ timeout: 5_000 });
  await expect(page.locator('section.verdict'), 'guide on screen within the target').toBeVisible({ timeout: GUIDE_TARGET_MS - (Date.now() - started) });
  info.annotations.push({ type: 'time to guide', description: `${Math.round((Date.now() - started) / 1000)} s` });
  await page.screenshot({ path: info.outputPath('guide-on-screen.png') });
  const verify = page.locator('.chip.verify');
  expect(await verify.allTextContents(), 'claims being checked').toContain('checking');

  await expect(page.locator('.live-done')).toBeVisible({ timeout: 5 * 60_000 });
  const after = (await verify.allTextContents()).map((v) => v.trim());
  expect(after).not.toContain('checking');
  expect(after.filter((v) => FINAL.test(v)).length, 'claims with a final verify state').toBeGreaterThan(0);
  info.annotations.push({ type: 'done', description: (await page.locator('.live-done').textContent()) ?? '' });
});
