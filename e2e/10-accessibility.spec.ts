// Accessibility by hand on five pages (no axe: @axe-core/playwright is not a dependency): landmarks, one h1, heading
// levels without gaps, a name on every input and select, a caption on every table, a name on every link and button.
import { expect, test } from '@playwright/test';
import type { GuideRow } from '../web/home/index';

const PAGES = ['/', '/g/github', 'agent-generated guide', '/report', '/method'];

for (const name of PAGES) {
  test(`${name}: landmarks, headings, names, captions`, async ({ page, request }) => {
    let path = name;
    if (name === 'agent-generated guide') {
      const guide = ((await (await request.get('/api/guides')).json()) as GuideRow[]).find((g) => g.badge === 'agent_generated');
      test.skip(!guide, 'no agent-generated guide in the library yet');
      path = '/g/' + guide!.slug;
    }
    await page.goto(path);
    await expect(page.locator('main h1')).toBeVisible();

    await expect(page.getByRole('main')).toHaveCount(1);
    await expect(page.getByRole('navigation', { name: 'Main' })).toHaveCount(1);
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);

    const found = await page.evaluate(() => {
      const visible = (e: Element) => (e as HTMLElement).checkVisibility() || e.classList.contains('visually-hidden') || !!e.closest('.visually-hidden');
      const levels = [...document.querySelectorAll('h1, h2, h3, h4, h5, h6')].filter(visible).map((h) => Number(h.tagName[1]));
      const skipped = levels.flatMap((l, i) => (i > 0 && l > levels[i - 1] + 1 ? [`h${levels[i - 1]} then h${l}`] : []));
      const nameOf = (e: Element) => {
        const by = e.getAttribute('aria-labelledby');
        const labelled = by ? by.split(' ').map((id) => document.getElementById(id)?.textContent ?? '').join(' ') : '';
        const labels = 'labels' in e ? [...((e as HTMLInputElement).labels ?? [])].map((l) => l.textContent ?? '').join(' ') : '';
        return (e.getAttribute('aria-label') ?? '') + labelled + labels + (e.matches('a, button, summary') ? e.textContent ?? '' : '') + (e.getAttribute('title') ?? '');
      };
      const unnamed = (sel: string) =>
        [...document.querySelectorAll(sel)].filter((e) => !nameOf(e).trim()).map((e) => e.outerHTML.slice(0, 80));
      return {
        skipped,
        controls: unnamed('input:not([type=hidden]), select, textarea'),
        links: unnamed('a[href], button, summary'),
        regions: unnamed('[role=region]'),
        tables: [...document.querySelectorAll('table')].filter((t) => !t.querySelector('caption')?.textContent?.trim()).map((t) => t.outerHTML.slice(0, 80)),
        images: [...document.querySelectorAll('img:not([alt])')].map((i) => i.outerHTML.slice(0, 80)),
      };
    });
    expect.soft(found.skipped, 'heading levels skipped').toEqual([]);
    expect.soft(found.controls, 'inputs and selects without a label').toEqual([]);
    expect.soft(found.links, 'links and buttons without a name').toEqual([]);
    expect.soft(found.regions, 'scroll regions without a name').toEqual([]);
    expect.soft(found.tables, 'tables without a caption').toEqual([]);
    expect.soft(found.images, 'images without alt').toEqual([]);
  });
}
