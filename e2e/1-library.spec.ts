// Spec 1, library: the 13 hand-checked guides, the apps not generated yet, and both filters.
import { expect, test, type Page } from '@playwright/test';
import list from '../data/batch/list.json' with { type: 'json' };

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

test('the index lists the 13 hand-checked guides, then the apps not generated yet', async ({ page }) => {
  const rows: Row[] = await readRows(page);
  const guides = rows.filter((r) => r.guide === 'Hand-checked');
  expect(guides.map((r) => r.href).sort()).toEqual(HAND_CHECKED.map((s) => '/g/' + s).sort());
  for (const r of guides) {
    expect(DIFFICULTY).toContain(r.difficulty);
    expect(r.verified).toMatch(/^\d+ of \d+$/);
  }

  // Every list entry without a guide is shown as not generated: no guide link, an on-demand link, no made-up difficulty or share.
  const waiting = rows.filter((r) => r.guide === 'Generate on demand');
  const expected = list.filter((e) => !HAND_CHECKED.includes(e.slug));
  expect(waiting.map((r) => r.app)).toEqual([...expected].sort((a, b) => a.rank - b.rank).map((e) => e.app));
  for (const r of waiting) {
    expect(r.href, r.app).toBeNull();
    expect(r.guideHref, r.app).toBe('/new?q=' + encodeURIComponent(r.app));
    expect(r.difficulty, r.app).toBe('Not known yet');
    expect(r.verified, r.app).toBe('');
  }
  expect(rows.length).toBe(guides.length + waiting.length);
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
