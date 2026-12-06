// Spec 3, the two copy buttons: click, then read what landed on the clipboard.
import { expect, test } from '@playwright/test';

test.use({ permissions: ['clipboard-read', 'clipboard-write'] });

const one = (s: string) => s.replace(/\s+/g, ' ').trim();

for (const slug of ['gmail', 'github', 'slack']) {
  test(`/g/${slug} copy buttons`, async ({ page, request }) => {
    const guide = await (await request.get('/api/guides/' + slug)).json();
    await page.goto('/g/' + slug);
    const status = page.locator('.copy-status');
    const clipboard = () => page.evaluate(() => navigator.clipboard.readText());

    await page.getByRole('button', { name: 'Copy as Markdown' }).click();
    await expect(status).toHaveText(/Copied as Markdown\./);
    const md = await clipboard();
    expect(md.startsWith('# ' + one(guide.meta.app))).toBe(true);
    expect(md).toContain(one(guide.body.summary.text));
    expect(md).toContain(`checked ${guide.meta.checked_on}`);
    const urls = new Set<string>();
    JSON.stringify(guide.body, (k, v) => (k === 'url' && typeof v === 'string' && urls.add(v), v));
    expect(urls.size).toBeGreaterThan(0);
    for (const u of urls) expect.soft(md, 'source ' + u).toContain(u);

    await page.getByRole('button', { name: 'Copy agent brief' }).click();
    await expect(status).toHaveText(/Copied the agent brief\./);
    const lines = (await clipboard()).split(/\r?\n/); // the Windows clipboard turns \n into \r\n
    expect(lines.filter((l) => l === 'Rules:'), 'Rules block').toHaveLength(1);

    // The numbered list is the steps in order, with a STOP at every "you" and "wait" step and none elsewhere.
    const numbered = lines.filter((l) => /^\d+\. /.test(l));
    const steps: { actor: string; claim: { text: string } }[] = guide.body.steps;
    expect(numbered).toHaveLength(steps.length);
    steps.forEach((s, i) => {
      const line = numbered[i];
      expect(line.startsWith(`${i + 1}. `), line).toBe(true);
      expect(line, line).toContain(one(s.claim.text));
      if (s.actor === 'agent') expect(line, line).not.toContain('STOP');
      else expect(line, line).toMatch(new RegExp(`^${i + 1}\\. STOP: `));
    });

    // Guide text stays inside the numbered list: no other line holds any step or claim text.
    const outside = lines.filter((l) => !/^\d+\. /.test(l));
    expect(lines.indexOf('Steps:')).toBe(lines.length - numbered.length - 1);
    for (const s of steps) for (const l of outside) expect.soft(l, 'line outside the list').not.toContain(one(s.claim.text));
  });
}
