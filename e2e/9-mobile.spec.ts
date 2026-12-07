// Phone size (360 x 640): no sideways scroll, tables readable, tap targets not tiny, on five pages. One screenshot each
// goes to the test output folder (test-results/), not the repo.
import { expect, test, type Page } from '@playwright/test';
import type { GuideRow } from '../web/home/index';

test.beforeEach(({}, info) => test.skip(info.project.name !== 'phone-360', 'mobile checks run at 360 x 640'));

const PAGES = ['/', '/g/github', 'agent-generated guide', '/report', '/method'];

/** Tap targets on the page that are too small, as "tag \"text\" width x height"; empty when none are. */
const smallTargets = (page: Page) =>
  page.evaluate(() => {
    // Tap targets, WCAG 2.5.8: at least 24 x 24 CSS px, or a 24 px circle on the target's centre touches no other target
    // (the spacing exception). Links inside running text are left out, as the rule does. The nav links get no exception:
    // they are the main way around the site on a phone.
    const inSentence = (e: Element) => getComputedStyle(e).display === 'inline' && e.parentElement?.closest('p, li, td, th, dd, blockquote') !== null;
    const targets = [...document.querySelectorAll('a[href], button, select, input, summary')]
      .filter((e) => (e as HTMLElement).checkVisibility() && !e.closest('.visually-hidden'))
      .map((e) => ({ e, r: e.getBoundingClientRect() }));
    const touches = (cx: number, cy: number, r: DOMRect) => Math.hypot(cx - Math.max(r.left, Math.min(cx, r.right)), cy - Math.max(r.top, Math.min(cy, r.bottom))) < 12;
    return targets
      .filter(({ e, r }) => !inSentence(e) && (r.width < 24 || r.height < 24))
      .filter(({ e, r }) => {
        if (e.closest('.site-nav')) return true;
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        return targets.some((o) => o.e !== e && (touches(cx, cy, o.r) || ((o.r.width < 24 || o.r.height < 24) && Math.hypot(cx - o.r.left - o.r.width / 2, cy - o.r.top - o.r.height / 2) < 24)));
      })
      .map(({ e, r }) => `${e.tagName.toLowerCase()} "${(e.textContent ?? '').trim().slice(0, 30)}" ${Math.round(r.width)} x ${Math.round(r.height)}`);
  });

for (const name of PAGES) {
  test(`${name} at 360 px`, async ({ page, request }, info) => {
    let path = name;
    if (name === 'agent-generated guide') {
      const guide = ((await (await request.get('/api/guides')).json()) as GuideRow[]).find((g) => g.badge === 'agent_generated');
      test.skip(!guide, 'no agent-generated guide in the library yet');
      path = '/g/' + guide!.slug;
    }
    await page.goto(path);
    await expect(page.locator('main h1')).toBeVisible();
    await page.screenshot({ path: info.outputPath((path.replace(/\W+/g, '-').replace(/^-|-$/g, '') || 'home') + '-360.png'), fullPage: true });

    const m = await page.evaluate(() => {
      const vw = document.documentElement.clientWidth;
      const scrollsX = (e: Element) => ['auto', 'scroll'].includes(getComputedStyle(e).overflowX);
      const tables = [...document.querySelectorAll('main table')].map((t) => {
        let wrap: Element | null = t.parentElement;
        while (wrap && wrap !== document.body && !scrollsX(wrap)) wrap = wrap.parentElement;
        const own = wrap && wrap !== document.body ? wrap : null;
        return {
          caption: t.querySelector('caption')?.textContent?.trim().slice(0, 40) ?? '(no caption)',
          width: Math.round(t.getBoundingClientRect().width),
          region: own ? Math.round(own.getBoundingClientRect().right) : null,
          regionFocusable: own ? (own as HTMLElement).tabIndex >= 0 : false,
        };
      });
      return { vw, scrollWidth: document.documentElement.scrollWidth, tables };
    });

    expect.soft(m.scrollWidth, 'page width (no sideways scroll)').toBeLessThanOrEqual(m.vw);
    for (const t of m.tables) {
      // A table wider than the screen must scroll inside its own focusable region that ends inside the screen.
      if (t.width <= m.vw) continue;
      expect.soft(t.region, `table "${t.caption}" (${t.width} px) has no scroll region of its own`).not.toBeNull();
      if (t.region !== null) {
        expect.soft(t.region, `table "${t.caption}" region right edge`).toBeLessThanOrEqual(m.vw);
        expect.soft(t.regionFocusable, `table "${t.caption}" region reachable by keyboard`).toBe(true);
      }
    }
    expect.soft(await smallTargets(page), 'tap targets under 24 x 24 px').toEqual([]);
  });
}

// The tap-target check alone, over every guide in the library: guide text decides how many source links sit side by side.
test('tap targets on every guide in the library', async ({ page, request }) => {
  const slugs = ((await (await request.get('/api/guides')).json()) as GuideRow[]).map((g) => g.slug);
  test.setTimeout(30_000 + slugs.length * 10_000);
  const failed: string[] = [];
  for (const slug of slugs) {
    await page.goto('/g/' + slug);
    await expect(page.locator('section.verdict')).toBeVisible();
    const small = await smallTargets(page);
    if (small.length) failed.push(`${slug}: ${small.join(', ')}`);
  }
  expect(failed, `guides with tap targets under 24 x 24 px, of ${slugs.length}`).toEqual([]);
});
