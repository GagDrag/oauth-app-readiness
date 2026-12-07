// Spec 13, runs left today. No spend: /api/status is stubbed and every /api/generate request is answered by the test, so
// nothing reaches the Worker's generate route. Runs at 360 and 1280 (both projects).
import { expect, test, type Page } from '@playwright/test';

const LINE = 'You can start 20 new guides a day. 17 left today. Library guides are free to open.';
const status = (extra: object) => ({ ok: true, turnstile_site_key: '', generation: 'open', reason: '', ...extra });
const noSideScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

test('home shows the runs left under the search box, and nothing moves when the status arrives', async ({ page }) => {
  let answer!: () => void;
  const held = new Promise<void>((r) => (answer = r));
  await page.route('**/api/status', async (r) => {
    await held; // hold the status so the page can be measured before it
    await r.fulfill({ json: status({ runs_per_day: 20, runs_left: 17 }) });
  });
  await page.route('**/api/guides', (r) => r.fulfill({ json: [] }));
  await page.goto('/');
  await expect(page.locator('#library-caption')).toBeVisible();
  const line = page.locator('.ask .runs-line');
  await expect(line).toHaveText('');
  const before = (await page.locator('#library-heading').boundingBox())!.y;
  answer();
  await expect(line).toHaveText(LINE);
  expect((await page.locator('#library-heading').boundingBox())!.y, 'the library does not move').toBe(before);
  expect(await noSideScroll(page)).toBe(true);
  await page.screenshot({ path: test.info().outputPath('home-runs-line.png') });
});

test('home says the limit without a number when the count failed, and nothing for an older status', async ({ page }) => {
  let body: object = status({ runs_per_day: 20 });
  await page.route('**/api/status', (r) => r.fulfill({ json: body }));
  await page.goto('/');
  await expect(page.locator('.ask .runs-line')).toHaveText('You can start 20 new guides a day. Library guides are free to open.');
  body = status({});
  await page.reload();
  await expect(page.locator('#library-caption')).toBeVisible();
  await expect(page.locator('.ask .runs-line')).toHaveText('');
});

test('/new shows the runs left, no number during the run, and the new count after a refusal', async ({ page }) => {
  let generates = 0;
  let statusAfter = 0;
  await page.route('**/api/status', (r) => {
    if (generates) statusAfter++;
    return r.fulfill({ json: status({ runs_per_day: 20, runs_left: generates ? 0 : 1 }) });
  });
  let answer!: () => void;
  const held = new Promise<void>((r) => (answer = r));
  await page.route('**/api/generate', async (r) => {
    generates++;
    await held; // the run is "running" until the test lets the refusal through
    await r.fulfill({ status: 429, json: { error: 'ip_limited', message: "You have used today's new guides. Try again tomorrow, or browse the library." } });
  });
  // With no site key the run starts at once (the stubs above answer it); the line keeps the limit and drops the number meanwhile.
  await page.goto('/new?q=Harvest');
  const line = page.locator('.runs-line');
  await expect(line).toHaveText('You can start 20 new guides a day. Library guides are free to open.');
  answer();
  await expect(page.getByRole('alert')).toContainText("You have used today's new guides.");
  await expect(line).toHaveText('You can start 20 new guides a day. 0 left today. Library guides are free to open.');
  expect(generates).toBe(1);
  expect(statusAfter, 'the status is asked again after the refusal').toBe(1);
  expect(await noSideScroll(page)).toBe(true);
  await page.screenshot({ path: test.info().outputPath('new-runs-line.png') });
});

test('home shows no runs line while generation is paused, only the paused notice', async ({ page }) => {
  await page.route('**/api/status', (r) => r.fulfill({ json: status({ generation: 'paused', reason: 'Live generation is paused for today because the daily budget is used up.', runs_per_day: 20, runs_left: 17 }) }));
  await page.goto('/');
  await expect(page.getByRole('status').filter({ hasText: 'New guides are paused' })).toBeVisible();
  await expect(page.locator('.ask .runs-line')).toHaveText('');
});

test('/new shows no runs line after a paused refusal', async ({ page }) => {
  let generates = 0;
  await page.route('**/api/status', (r) => r.fulfill({ json: status({ generation: generates ? 'paused' : 'open', runs_per_day: 20, runs_left: 5 }) }));
  await page.route('**/api/generate', (r) => {
    generates++;
    return r.fulfill({ status: 503, json: { error: 'paused', message: 'Live generation is paused for today because the daily budget is used up.' } });
  });
  await page.goto('/new?q=Harvest');
  await expect(page.getByRole('alert')).toContainText('New guides are paused for today');
  await expect(page.locator('.runs-line')).toHaveText('');
  expect(generates).toBe(1);
});
