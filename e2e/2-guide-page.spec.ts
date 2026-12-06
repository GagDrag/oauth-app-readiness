// Spec 2, guide page: verdict card above the fold, no sideways scroll, chips, safe links, honest verify states.
import { expect, test } from '@playwright/test';

const LEVELS = ['Tested by us', 'Docs say', 'Community reports', 'Unverified'];
const VERIFY = ['not checked', 'confirmed', 'downgraded', 'disputed', 'could not re-check'];

for (const slug of ['gmail', 'github', 'slack']) {
  test(`/g/${slug}`, async ({ page, request }, info) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const guide = await (await request.get('/api/guides/' + slug)).json();
    await page.goto('/g/' + slug);
    const card = page.locator('section.verdict');
    await expect(card).toBeVisible();
    await page.screenshot({ path: info.outputPath(`${slug}-${info.project.name}.png`) });

    // The whole verdict card fits in the first screen, before any scroll.
    const vp = page.viewportSize()!;
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    const box = (await card.boundingBox())!;
    expect.soft(box.x, 'card left edge').toBeGreaterThanOrEqual(0);
    expect.soft(box.y, 'card top edge').toBeGreaterThanOrEqual(0);
    expect.soft(box.x + box.width, 'card right edge').toBeLessThanOrEqual(vp.width);
    expect.soft(box.y + box.height, 'card bottom edge').toBeLessThanOrEqual(vp.height);

    // No sideways scroll.
    const widths = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth }));
    expect.soft(widths.scroll, 'page scroll width').toBeLessThanOrEqual(widths.client);

    for (const h of ['Verdict in full', 'Composio', 'Steps', 'Sources']) await expect.soft(page.getByRole('heading', { level: 2, name: h, exact: true })).toBeVisible();

    // Level and verify chips render with their words.
    const levels = await page.locator('.chip.level').allTextContents();
    expect(levels.length).toBeGreaterThan(0);
    for (const l of new Set(levels)) expect.soft(LEVELS, 'level chip').toContain(l);
    const verifies = await page.locator('.chip.verify').allTextContents();
    expect(verifies.length).toBeGreaterThan(0);
    for (const v of new Set(verifies)) expect.soft(VERIFY, 'verify chip').toContain(v.trim());

    // Every source link is http(s); claim links may also point at a field note (#fn-).
    const sources = await page.locator('ol.sources a').evaluateAll((as) => as.map((a) => a.getAttribute('href') ?? ''));
    expect(sources.length).toBeGreaterThan(0);
    for (const href of sources) expect.soft(href, 'source link').toMatch(/^https?:\/\//);
    const claimLinks = await page.locator('article.guide a').evaluateAll((as) => as.map((a) => a.getAttribute('href') ?? ''));
    for (const href of claimLinks) expect.soft(href, 'guide link').toMatch(/^(https?:\/\/|#fn-)/);

    // A claim the verifier never reached reads "not checked", never "checking".
    expect.soft(verifies.map((v) => v.trim()), 'verify chips').not.toContain('checking');
    if (JSON.stringify(guide).includes('"verify":"pending"')) expect.soft(verifies.map((v) => v.trim())).toContain('not checked');

    expect.soft(errors, 'page errors').toEqual([]);
  });
}
