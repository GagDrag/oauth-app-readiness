// Spec 1, library: the 13 hand-checked guides, then any agent drafts, then any apps on the batch list without a guide, each part under its heading (a part with no rows has no heading), and both filters.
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
    trs.filter((tr) => !tr.querySelector('th[scope="rowgroup"]')).map((tr) => {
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

test('the index lists hand-checked guides, then agent drafts, each by app name, then any apps not generated yet', async ({ page, request }) => {
  const guides = (await (await request.get('/api/guides')).json()) as GuideRow[];
  const rows: Row[] = await readRows(page);
  const guideRows = rows.slice(0, guides.length);
  // List entries with no guide: none once the batch has run, so the last heading and rows exist only when this is not empty.
  const have = new Set(guides.map((g) => g.slug));
  const missing = [...list].filter((e) => !have.has(e.slug)).sort((a, b) => a.rank - b.rank);

  // Hand-checked guides first, then agent drafts, each part sorted by app name, each row with its own badge, difficulty and verified share from the API.
  const byApp = (badge: GuideRow['badge']) => guides.filter((g) => g.badge === badge).sort((a, b) => a.app.localeCompare(b.app));
  expect(guideRows.map((r) => r.href)).toEqual([...byApp('hand_checked'), ...byApp('agent_generated')].map((g) => '/g/' + g.slug));
  const headings = await page.locator('table th[scope="rowgroup"]').allTextContents();
  expect(headings.map((h) => h.trim())).toEqual(
    ['Hand-checked guides', byApp('agent_generated').length ? 'Agent drafts, not hand-checked' : '', missing.length ? 'Not generated yet' : ''].filter(Boolean),
  );
  for (const r of guideRows) {
    const g = guides.find((x) => '/g/' + x.slug === r.href)!;
    expect(r.guide, g.slug).toBe(BADGE_LABEL[g.badge]);
    expect(r.difficulty, g.slug).toBe(DIFFICULTY_LABEL[g.difficulty]);
    // The count, then the row's note if it has one (see the Verified notes test below).
    expect(r.verified, g.slug).toMatch(new RegExp(`^${g.verified.n} of ${g.verified.m}(pages unreadable|most claims not backed by their source)?$`));
  }
  // The 13 hand-checked guides of spec section 9 are all there; agent drafts may be any number.
  expect(guides.filter((g) => g.badge === 'hand_checked').map((g) => g.slug).sort()).toEqual([...HAND_CHECKED].sort());

  // Then every list entry without a guide (if any), in priority order, shown as not generated: no guide link, an on-demand link,
  // no made-up difficulty or share.
  const waiting = rows.slice(guides.length);
  expect(waiting.map((r) => r.app)).toEqual(missing.map((e) => e.app));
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

test('the line under the title counts the guides GET /api/guides returns, and follows it', async ({ page, request }) => {
  const guides = (await (await request.get('/api/guides')).json()) as GuideRow[];
  await page.goto('/');
  // web/home/index.ts cannot load here (it reaches a JSON import without an attribute), so the line is spelled out (the setup attempts are the SETUP_ATTEMPTS list there: GitHub, Google, Slack).
  const line = (g: GuideRow[]) => {
    const hand = g.filter((r) => r.badge === 'hand_checked').length;
    return `${g.length} apps: ${hand} hand-checked guides, ${g.length - hand} agent drafts, a live agent for any other app, and real setup attempts on GitHub, Google and Slack.`;
  };
  await expect(page.locator('.scope')).toHaveText(line(guides));
  await expect(page.locator('.scope')).toContainText(`${guides.length} apps: ${guides.filter((g) => g.badge === 'hand_checked').length} hand-checked guides`);
  // One more agent draft from a live run: one more in the line.
  const extra = { ...guides[0], slug: 'scope_e2e', app: 'Scope e2e', badge: 'agent_generated' as const };
  await page.route('**/api/guides', (r) => r.fulfill({ json: [...guides, extra] }));
  await page.reload();
  await expect(page.locator('.scope')).toHaveText(line([...guides, extra]));
  await expect(page.locator('.scope')).toContainText(`${guides.length + 1} apps:`);
});

test('the Verified notes and their help sentence show only once the API sends the unreadable count', async ({ page, request }) => {
  const guides = (await (await request.get('/api/guides')).json()) as GuideRow[];
  const help = page.getByText('A note beside a low count says why');
  if (guides.every((g) => g.unreadable == null)) {
    await page.goto('/');
    await expect(page.locator('#library-caption')).toBeVisible();
    await expect(help).toHaveCount(0);
    await expect(page.locator('.verified-note')).toHaveCount(0);
  }
  // With the count: a draft at 0 of 28, 2 unreadable, reads as one to distrust.
  const low = { ...guides[0], slug: 'note_e2e', app: 'Note e2e', badge: 'agent_generated' as const, verified: { n: 0, m: 28 }, unreadable: 2 };
  await page.route('**/api/guides', (r) => r.fulfill({ json: [...guides, low] }));
  await page.goto('/');
  await expect(help).toBeVisible();
  await expect(page.getByRole('row', { name: /Note e2e/ })).toContainText('most claims not backed by their source');
});
