// Temporary: before/after screenshots for the presentation pass. Not committed.
import { readFileSync } from 'node:fs';
import { test, type Page } from '@playwright/test';
const OUT = process.env.SHOTS ?? 'shots';
const events = readFileSync('shared/fixtures/run-events.sample.jsonl', 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
for (const e of events) { if (e.slug) e.slug = 'sample_run_e2e'; if (e.guide) e.guide.meta.slug = 'sample_run_e2e'; }
const frames = events.map((e: { type: string }) => `event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`).join('');
const shot = (page: Page, name: string, w: number, full = false) => page.screenshot({ path: `${OUT}/${name}-${w}.png`, fullPage: full });
for (const [w, h] of [[360, 640], [390, 844], [1280, 720]]) {
  test.describe(`at ${w}`, () => {
    test.use({ viewport: { width: w, height: h } });
    test('pages', async ({ page }) => {
      await page.goto('/report'); await page.locator('h1').waitFor(); await shot(page, 'report-top', w);
      for (const s of ['gmail', 'asana']) { await page.goto('/g/' + s); await page.locator('section.verdict').waitFor(); await shot(page, `card-${s}`, w); }
      await page.goto('/method'); const who = page.locator('h2', { hasText: 'Who built this' }); await who.scrollIntoViewIfNeeded(); await who.evaluate((e) => window.scrollTo(0, e.getBoundingClientRect().top + window.scrollY - 16)); await shot(page, 'method-who', w);
      await page.goto('/'); await page.locator('#library-caption').waitFor(); await shot(page, 'home-top', w);
    });
    test('done banner', async ({ page }) => {
      await page.route('**/api/status', (r) => r.fulfill({ json: { ok: true, turnstile_site_key: '', generation: 'open', reason: '' } }));
      await page.route('**/api/guides/sample_run_e2e', (r) => r.fulfill({ status: 404, json: { error: 'not found' } }));
      await page.addInitScript((body) => {
        const real = window.fetch;
        window.fetch = async (input, init) => {
          const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
          if (!url.includes('/api/generate')) return real(input, init);
          return new Response(new Blob([body]).stream(), { headers: { 'content-type': 'text/event-stream' } });
        };
      }, frames);
      await page.goto('/new?q=sample');
      await page.locator('.live-done').waitFor();
      await page.waitForTimeout(400);
      await shot(page, 'done-banner', w);
    });
  });
}
