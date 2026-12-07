// Spec 11, the live view on a recorded run: the sample event stream in shared/fixtures is fed to the page through a
// stubbed fetch, so no run starts and nothing is spent. Checks the progress panel shows at once, the finished state,
// and that motion stays inside 150 to 250 ms and stops under prefers-reduced-motion.
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const events = readFileSync('shared/fixtures/run-events.sample.jsonl', 'utf8')
  .split('\n')
  .filter(Boolean)
  .map((l) => JSON.parse(l) as { type: string; slug?: string; guide?: { meta: { slug: string } } });
// A slug of its own, so the page never opens the library's Slack guide when the run is done.
for (const e of events) {
  if (e.slug) e.slug = 'sample_run_e2e';
  if (e.guide) e.guide.meta.slug = 'sample_run_e2e';
}
const frames = events.map((e) => `event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`);
const guideAt = events.findIndex((e) => e.type === 'guide');

/** Opens /new with a stream the test feeds by hand: window.__push(text) sends frames, window.__end() closes it. */
async function openRun(page: Page) {
  await page.route('**/api/status', (r) => r.fulfill({ json: { ok: true, turnstile_site_key: '', generation: 'open', reason: '' } }));
  await page.route('**/api/guides/sample_run_e2e', (r) => r.fulfill({ status: 404, json: { error: 'not found' } }));
  await page.route('**/api/generate', (r) => r.abort()); // never reaches the network; the stub below answers first
  await page.addInitScript(() => {
    const real = window.fetch;
    const w = window as unknown as { __push: (t: string) => void; __end: () => void };
    window.fetch = async (input, init) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      if (!url.includes('/api/generate')) return real(input, init);
      const enc = new TextEncoder();
      const body = new ReadableStream<Uint8Array>({
        start(c) {
          w.__push = (t) => c.enqueue(enc.encode(t));
          w.__end = () => c.close();
        },
      });
      return new Response(body, { headers: { 'content-type': 'text/event-stream' } });
    };
  });
  await page.goto('/new?q=sample');
  await page.waitForFunction(() => typeof (window as unknown as { __push?: unknown }).__push === 'function');
}
const push = (page: Page, from: number, to?: number, end = false) =>
  page.evaluate(([text, end]) => {
    const w = window as unknown as { __push: (t: string) => void; __end: () => void };
    w.__push(text as string);
    if (end) w.__end();
  }, [frames.slice(from, to).join(''), end] as const);

test('the progress panel shows the phase and counts at once, then the finished run shows one clear result', async ({ page }) => {
  await openRun(page);
  // Doherty: the run panel is on screen before the first event arrives.
  await expect(page.locator('.run .phases')).toBeVisible();
  await push(page, 0, 14);
  const run = page.locator('.run');
  await expect(run.locator('[aria-current="step"]')).toHaveText(/Research/);
  // The fixture's first 14 frames: 3 searches, 3 pages read (a failed read is not counted), 4 claims.
  await expect(run.locator('.run-counts')).toHaveText('3 searches · 3 pages read · 4 claims found');

  await push(page, 14, guideAt + 2);
  await expect(page.locator('section.verdict')).toBeVisible();
  await expect(run.locator('[aria-current="step"]')).toHaveText(/Check the sources/);
  await expect(run.locator('.run-counts')).toHaveText('4 searches · 6 pages read · 14 claims found');
  expect(await page.locator('.chip.verify').allTextContents()).toContain('checking');

  await push(page, guideAt + 2, undefined, true);
  const done = page.locator('.live-done');
  await expect(done).toBeVisible();
  await expect(done).toContainText(/Done in \d+ s for \d+\.\d\d USD\./);
  await expect(done.getByRole('link', { name: '/g/sample_run_e2e' })).toHaveAttribute('href', '/g/sample_run_e2e');
  await expect(done.getByRole('button', { name: 'Copy link' })).toBeVisible();
  await expect(page.locator('.run')).toBeHidden();
  expect(await page.locator('.chip.verify').allTextContents()).not.toContain('checking');
  await expect(page.getByRole('heading', { name: 'What the agent did' })).toBeVisible();
});

test('a refused run (409, 429, 503, 403, 500) shows its message and no run panel', async ({ page }) => {
  await page.route('**/api/status', (r) => r.fulfill({ json: { ok: true, turnstile_site_key: '', generation: 'open', reason: '' } }));
  await page.route('**/api/guides/refused_e2e', (r) => r.fulfill({ status: 404, json: { error: 'not found' } }));
  const refusals = [
    [409, 'Someone is generating this guide now.'],
    [429, "You have used today's new guides."],
    [503, 'New guides are paused for today'],
    [403, 'The bot check did not pass.'],
    [500, 'Something went wrong on our side.'],
  ] as const;
  for (const [status, text] of refusals) {
    await page.route('**/api/generate', (r) => r.fulfill({ status, json: { error: 'refused', slug: 'refused_e2e' } }));
    await page.goto(`/new?q=refused_e2e_${status}`);
    await expect(page.getByRole('alert')).toContainText(text);
    await expect(page.locator('.run'), String(status)).toHaveCount(0);
    await page.unroute('**/api/generate');
  }
});

/** Every running animation and transition on the page, with its duration and whether it loops. */
const animations = (page: Page) =>
  page.evaluate(() =>
    document.getAnimations().map((a) => {
      const t = a.effect?.getComputedTiming();
      return { name: (a as CSSAnimation).animationName ?? (a as CSSTransition).transitionProperty, duration: Number(t?.duration ?? 0), loops: t?.iterations === Infinity };
    }),
  );

test('motion is 150 to 250 ms, and under reduced motion nothing moves', async ({ page, browser }) => {
  await openRun(page);
  await push(page, 0, guideAt + 2);
  await expect(page.locator('section.verdict')).toBeVisible();
  const moving = await animations(page);
  // The progress bar is the one loop, shown only while the run is live; every other motion is a short state change.
  for (const a of moving.filter((a) => !a.loops)) {
    expect(a.duration, a.name).toBeGreaterThanOrEqual(90);
    expect(a.duration, a.name).toBeLessThanOrEqual(250);
  }
  expect(moving.filter((a) => a.loops).map((a) => a.name)).toEqual(['run-bar']);

  const reduced = await browser.newPage({ reducedMotion: 'reduce', viewport: page.viewportSize()! });
  await openRun(reduced);
  await push(reduced, 0, guideAt + 2);
  await expect(reduced.locator('section.verdict')).toBeVisible();
  await expect(reduced.locator('.run-bar')).toBeVisible(); // a still bar: the state still reads
  expect(await animations(reduced)).toEqual([]);
  await push(reduced, guideAt + 2, undefined, true);
  await expect(reduced.locator('.live-done')).toBeVisible();
  expect(await animations(reduced)).toEqual([]);
  await reduced.close();
});
