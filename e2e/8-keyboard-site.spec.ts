// Keyboard only, at 1280 x 720: home (nav, search box, filters, a guide link) and the guide page copy buttons.
// Never submits the generate form: public generation costs money and the bot check stops automated browsers.
import { expect, test, type Page } from '@playwright/test';

test.use({ permissions: ['clipboard-read', 'clipboard-write'] });
test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop-1280', 'keyboard checks run at 1280 x 720'));

type Stop = { tag: string; name: string; href: string | null; ring: boolean; outline: string; frame: boolean } | null;
const focused = (page: Page): Promise<Stop> =>
  page.evaluate(() => {
    const e = document.activeElement as HTMLElement | null;
    if (!e || e === document.body) return null;
    const s = getComputedStyle(e);
    return {
      tag: e.tagName.toLowerCase(),
      name: (e.getAttribute('aria-label') ?? e.textContent ?? '').trim().slice(0, 60) || e.id || `.${e.className}`,
      href: e.getAttribute('href'),
      // The bot check (Turnstile) draws its own focus ring inside its frame, behind a shadow root we do not own.
      frame: e.tagName === 'IFRAME' || !!e.closest('.turnstile'),
      ring: e.matches(':focus-visible') && ((s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2) || s.boxShadow !== 'none'),
      outline: `${s.outlineStyle} ${s.outlineWidth}`,
    };
  });

/** Tabs through the whole page from the top and returns every stop, failing if focus never leaves the page. */
async function tabThrough(page: Page) {
  const reachable = await page.locator('a[href], button, select, input, textarea, summary, iframe, [tabindex="0"]').count();
  const stops: NonNullable<Stop>[] = [];
  for (let i = 0; i < reachable + 20; i++) {
    await page.keyboard.press('Tab');
    const f = await focused(page);
    if (!f) return stops; // focus left the page: no trap
    stops.push(f);
  }
  throw new Error(`focus never left the page after ${reachable + 20} Tabs; last stops: ${stops.slice(-3).map((s) => s.name).join(' | ')}`);
}

test('home: Tab reaches the nav, the search box, both filters and a guide link, each with a focus ring, and leaves the page', async ({ page }, info) => {
  await page.goto('/');
  await expect(page.locator('#library-caption')).toBeVisible();
  const stops = await tabThrough(page);
  const names = stops.map((s) => s.name);
  for (const nav of ['Guides', 'Report', 'Method']) expect(names, `nav link ${nav}`).toContain(nav);
  expect(stops.some((s) => s.tag === 'input' && s.name === 'q'), 'search box').toBe(true);
  expect(stops.filter((s) => s.tag === 'select').length, 'both filters').toBe(2);
  expect(stops.some((s) => s.href?.startsWith('/g/')), 'a guide link').toBe(true);
  const noRing = stops.filter((s) => !s.frame && !s.ring).map((s) => `${s.tag} "${s.name}" (outline ${s.outline})`);
  expect(noRing, 'stops without a visible focus ring').toEqual([]);

  // Enter on a guide link opens the guide.
  await page.goto('/');
  await expect(page.locator('#library-caption')).toBeVisible();
  for (let i = 0; i < 300 && !(await focused(page))?.href?.startsWith('/g/'); i++) await page.keyboard.press('Tab');
  await page.screenshot({ path: info.outputPath('home-guide-link-focused.png') });
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/g\//);
  await expect(page.locator('section.verdict')).toBeVisible();
});

for (const [key, button, message] of [
  ['Enter', 'Copy as Markdown', 'Copied as Markdown.'],
  ['Space', 'Copy as Markdown', 'Copied as Markdown.'],
  ['Enter', 'Copy agent brief', 'Copied the agent brief.'],
  ['Space', 'Copy agent brief', 'Copied the agent brief.'],
] as const) {
  test(`guide page: ${key} on ${button} copies and announces it`, async ({ page }) => {
    await page.goto('/g/github');
    await expect(page.locator('section.verdict')).toBeVisible();
    for (let i = 0; i < 300 && (await focused(page))?.name !== button; i++) await page.keyboard.press('Tab');
    const f = (await focused(page))!;
    expect(f.name).toBe(button);
    expect(f.ring, `focus ring on ${button}`).toBe(true);
    await page.keyboard.press(key);
    // The result is announced through a status region.
    await expect(page.getByRole('status').filter({ hasText: message })).toBeVisible();
    const text = await page.evaluate(() => navigator.clipboard.readText());
    expect(text).toContain(button === 'Copy agent brief' ? 'Rules:' : '# GitHub');
  });
}
