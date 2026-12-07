// Spec 7, per-IP limit. Runs only with E2E_LIVE=1, on a site deployed with the limit at 1, from an IP that already used
// its one run today (spec 5 does that). The order of commands is in docs/e2e.md. It starts no run and spends nothing.
// Turnstile runs in managed mode: this uses real Chrome, headed. If the check asks for a click, a human clicks it in the open window.
import { expect, test } from '@playwright/test';

// Must have no guide yet, or the site serves the cached one before the limit; pick an app outside data/batch/list.json, whose 87 apps all have a guide since the batch. The slug is what shared/slug.ts makes of the name.
const APP = process.env.E2E_APP2 ?? 'Harvest';
const SLUG = process.env.E2E_SLUG2 ?? 'harvest';

test.skip(!process.env.E2E_LIVE, 'needs a redeploy with IP_RUNS_PER_DAY at 1 and spec 5 first; set E2E_LIVE=1 to run it');
test.use({ channel: 'chrome', headless: false });

test(`the per-IP limit refuses ${APP}`, async ({ page, request }, info) => {
  test.skip(info.project.name !== 'desktop-1280', 'run once, at 1280 x 720');
  test.setTimeout(4 * 60_000);
  expect((await request.get(`/api/guides/${SLUG}`)).status(), `${APP} must have no guide yet; set E2E_APP2 and E2E_SLUG2`).toBe(404);
  expect((await (await request.get('/api/status')).json()).generation, 'generation must be open (cap not reached)').toBe('open');

  const generate = page.waitForResponse((r) => r.url().endsWith('/api/generate') && r.request().method() === 'POST' && r.status() !== 403, { timeout: 150_000 });
  await page.goto('/');
  await page.getByLabel('App name or URL').fill(APP);
  // Submit until the bot check has a token; a challenge that needs a click waits up to 2 minutes for a human.
  await expect(async () => {
    if (!page.url().includes('/new')) await page.getByRole('button', { name: 'Get the guide' }).click();
    expect(page.url()).toContain('/new?q=');
  }).toPass({ timeout: 120_000, intervals: [2_000] });

  const res = await generate;
  expect(res.status(), 'refused by the per-IP limit').toBe(429);
  expect(await res.json()).toMatchObject({ error: 'ip_limited' });
  await expect(page.getByText("You have used today's new guides.")).toBeVisible();
  await page.screenshot({ path: info.outputPath('ip-limited.png') });

  // No run started: no progress on the page and still no guide. The refusal comes before the reserve, so nothing is spent.
  await expect(page.locator('.timeline li')).toHaveCount(0);
  expect((await request.get(`/api/guides/${SLUG}`)).status()).toBe(404);
});
