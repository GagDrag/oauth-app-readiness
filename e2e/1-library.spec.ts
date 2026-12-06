// Spec 1, library: every guide with its badge (the 13 hand-checked ones and any agent-generated ones), the apps not generated yet, and both filters.
import { expect, test, type Page } from '@playwright/test';
import list from '../data/batch/list.json' with { type: 'json' };
import type { GuideRow } from '../web/home/index';
import { BADGE_LABEL, DIFFICULTY_LABEL } from '../web/lib/labels';

const HAND_CHECKED = ['github', 'notion', 'linear', 'shopify', 'xero', 'slack', 'hubspot', 'zoom', 'jira', 'gmail', 'instagram', 'linkedin', 'twitter'];
const STATUS = ['Managed app, no known caveat', 'Managed app, with a caveat', 'Own OAuth app needed', 'No-app toolkit', 'Not in Composio'];
const DIFFICULTY = ['Self-serve', 'Review for public use', 'Heavy review', 'Partner-gated'];

type Row = { app: string; href: string | null; guide: string; guideHref: string | null; difficulty: string; status: string; verified: string };
const readRows = (page: Page) =>
  page.locator('table tbody tr').evaluateAll((trs) =>
    trs.map((tr) => {
      const cells = [...tr.querySelectorAll('th, td')];
      const text = (i: number) => (cells[i]?.textContent ?? '').trim();
      return {
        app: text(0),
        href: cells[0].querySelector('a')?.getAttribute('href') ?? null,
        guide: (cells[1].querySelector('a')?.firstChild?.textContent ?? text(1)).trim(), // the link also holds a visually hidden "for <app>"
        guideHref: cells[1].querySelector('a')?.getAttribute('href') ?? null,
        difficulty: text(2),
        status: text(3),
        verified: text(4),
      };
    }),
  );

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#library-caption')).toHaveText(/^\d+ of \d+ apps$/);
});

test('the index lists every guide with its badge, by app name, then the apps not generated yet', async ({ page, request }) => {
  const guides = (await (await request.get('/api/guides')).json()) as GuideRow[];
  const rows: Row[] = await readRows(page);
  const guideRows = rows.slice(0, guides.length);

  // Guides first, sorted by app name, each with its own badge, difficulty and verified share from the API.
  expect(guideRows.map((r) => r.href)).toEqual([...guides].sort((a, b) => a.app.localeCompare(b.app)).map((g) => '/g/' + g.slug));
  for (const r of guideRows) {
    const g = guides.find((x) => '/g/' + x.slug === r.href)!;
    expect(r.guide, g.slug).toBe(BADGE_LABEL[g.badge]);
    expect(r.difficulty, g.slug).toBe(DIFFICULTY_LABEL[g.difficulty]);
    expect(r.verified, g.slug).toBe(`${g.verified.n} of ${g.verified.m}`);
  }
  // The 13 hand-checked guides of spec section 9 are all there; agent-generated guides may be any number.
  expect(guides.filter((g) => g.badge === 'hand_checked').map((g) => g.slug).sort()).toEqual([...HAND_CHECKED].sort());

  // Then every list entry without a guide, in priority order, shown as not generated: no guide link, an on-demand link,
  // no made-up difficulty or share.
  const waiting = rows.slice(guides.length);
  const have = new Set(guides.map((g) => g.slug));
  expect(waiting.map((r) => r.app)).toEqual([...list].filter((e) => !have.has(e.slug)).sort((a, b) => a.rank - b.rank).map((e) => e.app));
  for (const r of waiting) {
    expect(r.guide, r.app).toBe('Generate on demand');
    expect(r.href, r.app).toBeNull();
    expect(r.guideHref, r.app).toBe('/new?q=' + encodeURIComponent(r.app));
    expect(r.difficulty, r.app).toBe('Not known yet');
    expect(r.verified, r.app).toBe('');
  }
  await expect(page.locator('#library-caption')).toHaveText(`${rows.length} of ${rows.length} apps`);
});

for (const [name, values] of [['Composio status', STATUS], ['Difficulty', DIFFICULTY]] as const) {
  test(`each ${name} filter narrows the list`, async ({ page }) => {
    const all: Row[] = await readRows(page);
    const select = page.getByLabel(name);
    const column = name === 'Difficulty' ? 'difficulty' : 'status';
    for (const label of values) {
      await select.selectOption({ label });
      const want = all.filter((r) => r[column] === label).length;
      await expect(page.locator('#library-caption')).toHaveText(`${want} of ${all.length} apps`);
      const shown: Row[] = await readRows(page);
      expect(shown.length, label).toBe(want);
      expect(shown.every((r) => r[column] === label), label).toBe(true);
      expect(shown.length, label).toBeLessThan(all.length);
    }
    await select.selectOption({ label: 'Any' });
    await expect(page.locator('#library-caption')).toHaveText(`${all.length} of ${all.length} apps`);
  });
}
