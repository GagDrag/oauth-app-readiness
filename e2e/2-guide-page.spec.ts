// Spec 2, guide page, on every guide in the library (GET /api/guides): verdict card above the fold, no sideways scroll,
// chips, safe links, no "checking" on a finished guide. One page load per guide, and one list of every failure at the end.
import { expect, test, type Page } from '@playwright/test';
import type { GuideRow } from '../web/home/index';

const LEVELS = ['Tested by us', 'Docs say', 'Community reports', 'Unverified'];
const VERIFY = ['not checked', 'confirmed', 'downgraded', 'disputed', 'could not re-check'];
const SECTIONS = ['Verdict in full', 'Composio', 'Steps', 'Sources'];

/** Everything the checks need from one loaded guide page, read in a single round trip. */
const measure = (page: Page) =>
  page.evaluate(() => {
    const card = document.querySelector('section.verdict')!.getBoundingClientRect();
    const texts = (sel: string) => [...document.querySelectorAll(sel)].map((e) => (e.textContent ?? '').trim());
    const hrefs = (sel: string) => [...document.querySelectorAll(sel)].map((a) => a.getAttribute('href') ?? '');
    return {
      scrollY: window.scrollY,
      card: { left: card.left, top: card.top, right: card.right, bottom: card.bottom },
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      headings: texts('article.guide h2'),
      levels: texts('.chip.level'),
      verifies: texts('.chip.verify'),
      sources: hrefs('ol.sources a'),
      links: hrefs('article.guide a'),
    };
  });

/** What is wrong with one guide page; empty when nothing is. */
function problems(m: Awaited<ReturnType<typeof measure>>, vp: { width: number; height: number }, errors: string[]): string[] {
  const out: string[] = [];
  const px = (n: number) => `${Math.round(n)} px`;
  if (m.scrollY !== 0) out.push(`page opened scrolled to ${px(m.scrollY)}`);
  const { left, top, right, bottom } = m.card;
  if (left < 0 || top < 0 || right > vp.width || bottom > vp.height)
    out.push(`verdict card outside the first screen: left ${px(left)}, top ${px(top)}, right ${px(right)} of ${vp.width}, bottom ${px(bottom)} of ${vp.height}`);
  if (m.scrollWidth > m.clientWidth) out.push(`sideways scroll: page ${m.scrollWidth} px wide in a ${m.clientWidth} px viewport`);
  for (const h of SECTIONS) if (!m.headings.includes(h)) out.push(`section "${h}" missing`);
  if (m.levels.length === 0) out.push('no level chips');
  for (const l of new Set(m.levels)) if (!LEVELS.includes(l)) out.push(`unknown level chip "${l}"`);
  if (m.verifies.length === 0) out.push('no verify chips');
  for (const v of new Set(m.verifies)) if (!VERIFY.includes(v)) out.push(`verify chip reads "${v}"`); // "checking" lands here
  if (m.sources.length === 0) out.push('no source links');
  for (const h of m.sources) if (!/^https?:\/\//.test(h)) out.push(`source link not http(s): ${h}`);
  // #sec- links are the page's own "On this page" list, built in code from fixed section ids, never from guide data.
  for (const h of m.links) if (!/^(https?:\/\/|#fn-|#sec-[a-z-]+$)/.test(h)) out.push(`guide link not http(s), #fn- or #sec-: ${h}`);
  for (const e of errors) out.push(`page error: ${e}`);
  return out;
}

test('every guide in the library', async ({ page, request }, info) => {
  const slugs: string[] = ((await (await request.get('/api/guides')).json()) as { slug: string }[]).map((g) => g.slug);
  expect(slugs.length, 'guides in the library').toBeGreaterThanOrEqual(13);
  test.setTimeout(30_000 + slugs.length * 10_000);
  const vp = page.viewportSize()!;
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));

  const results: { slug: string; problems: string[] }[] = [];
  for (const slug of slugs) {
    errors.length = 0;
    const load = async () => {
      await page.goto('/g/' + slug);
      return page.locator('section.verdict').waitFor({ timeout: 10_000 }).then(() => true, () => false);
    };
    // One retry: a single blank load (seen once, the app shell itself missing) is a network blip; two in a row fail.
    const found = (await load()) || (info.annotations.push({ type: 'retried', description: slug }), await load());
    const p = found ? problems(await measure(page), vp, errors) : ['the guide did not load'];
    if (p.length) await page.screenshot({ path: info.outputPath(`${slug}.png`) });
    results.push({ slug, problems: p });
  }

  await info.attach('guides.json', { body: JSON.stringify(results, null, 2), contentType: 'application/json' });
  const failed = results.filter((r) => r.problems.length);
  const list = failed.map((r) => `${r.slug}:\n${r.problems.map((p) => '  - ' + p).join('\n')}`).join('\n');
  expect(failed.length, `${failed.length} of ${results.length} guides failed at ${vp.width} x ${vp.height}:\n${list}`).toBe(0);
});

test('an agent draft shows its badge, verified count and both copy buttons', async ({ page, request }) => {
  const guide = ((await (await request.get('/api/guides')).json()) as GuideRow[]).find((g) => g.badge === 'agent_generated');
  test.skip(!guide, 'no agent-generated guide in the library yet');
  await page.goto('/g/' + guide!.slug);
  const card = page.locator('section.verdict');
  await expect(card.locator('.chip.badge')).toHaveText('Agent draft, not hand-checked');
  await expect(card).toContainText(`${guide!.verified.n} of ${guide!.verified.m} claims confirmed`);
  await expect(page.getByRole('button', { name: 'Copy as Markdown' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Copy agent brief' })).toBeVisible();
});
