// Spec 4, keyboard only on the guide page: Tab order, a visible focus ring, Enter works, no focus trap.
import { expect, test, type Page } from '@playwright/test';

test.use({ permissions: ['clipboard-read', 'clipboard-write'] });

/** Marks every element a keyboard user should reach, in document order, and returns a short name for each. */
const markReachable = (page: Page) =>
  page.evaluate(() => {
    const els = [...document.querySelectorAll<HTMLElement>('a[href], button, select, input, textarea, summary, [tabindex]:not([tabindex="-1"])')].filter(
      (e) => e.checkVisibility() && !(e as HTMLButtonElement).disabled,
    );
    els.forEach((e, i) => e.setAttribute('data-e2e', String(i)));
    return els.map((e) => `${e.tagName.toLowerCase()} "${(e.textContent ?? '').trim().slice(0, 40)}"`);
  });

const focused = (page: Page) =>
  page.evaluate(() => {
    const e = document.activeElement as HTMLElement | null;
    if (!e || e === document.body) return null;
    const s = getComputedStyle(e);
    return {
      id: e.getAttribute('data-e2e'),
      name: `${e.tagName.toLowerCase()} "${(e.textContent ?? '').trim().slice(0, 40)}"`,
      ring: e.matches(':focus-visible') && ((s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2) || s.boxShadow !== 'none'),
      outline: `${s.outlineStyle} ${s.outlineWidth} ${s.outlineColor}`,
    };
  });

/** Presses Tab until the focused element has this accessible text; fails after 300 presses. */
async function tabTo(page: Page, text: string) {
  for (let i = 0; i < 300; i++) {
    await page.keyboard.press('Tab');
    if ((await focused(page))?.name.includes(text)) return;
  }
  throw new Error('Tab never reached ' + text);
}

test.beforeEach(async ({ page }) => {
  await page.goto('/g/github');
  await expect(page.locator('section.verdict')).toBeVisible();
});

test('Tab reaches every button and link in order, each with a visible focus ring, and leaves the page', async ({ page }, info) => {
  const reachable = await markReachable(page);
  expect(reachable.length).toBeGreaterThan(10);
  const seen: string[] = [];
  for (let i = 0; i < reachable.length; i++) {
    await page.keyboard.press('Tab');
    const f = await focused(page);
    expect(f, `Tab ${i + 1} focused nothing`).not.toBeNull();
    seen.push(f!.id ?? 'unmarked ' + f!.name);
    expect.soft(f!.ring, `no visible focus ring on ${f!.name} (outline ${f!.outline})`).toBe(true);
    if (f!.name.includes('Copy as Markdown')) {
      // A padded clip: an element screenshot would cut off the outline, which is drawn outside the element.
      const b = (await page.locator(':focus').boundingBox())!;
      await page.screenshot({ path: info.outputPath('focus-copy-markdown.png'), clip: { x: Math.max(0, b.x - 12), y: Math.max(0, b.y - 12), width: b.width + 24, height: b.height + 24 } });
    }
  }
  expect(seen).toEqual(reachable.map((_, i) => String(i)));
  // No focus trap: one more Tab moves focus off the page instead of back into it.
  await page.keyboard.press('Tab');
  expect(await focused(page)).toBeNull();
});

test('Enter activates the copy buttons and the track switch', async ({ page }) => {
  const status = page.locator('.copy-status');
  await tabTo(page, 'Copy as Markdown');
  await page.keyboard.press('Enter');
  await expect(status).toHaveText(/Copied as Markdown\./);
  await tabTo(page, 'Copy agent brief');
  await page.keyboard.press('Enter');
  await expect(status).toHaveText(/Copied the agent brief\./);
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('Rules:');

  await page.reload();
  const select = page.locator('.track-switch select');
  await expect(select).toHaveValue('0');
  for (let i = 0; i < 300 && !(await select.evaluate((e) => e === document.activeElement)); i++) await page.keyboard.press('Tab');
  await expect(select).toBeFocused();
  // Enter opens the list on some platforms; ArrowDown then picks the next track either way, and Enter closes it.
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(select).toHaveValue('1');
  const names = await select.locator('option').allTextContents();
  await expect(page.locator('.track-switch select option:checked')).toHaveText(names[1]);
});

test('forced-colors mode keeps a visible focus ring', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop-1280', 'run once, at 1280 x 720');
  await page.emulateMedia({ forcedColors: 'active' });
  await tabTo(page, 'Copy as Markdown');
  const f = (await focused(page))!;
  expect(f.ring, `outline ${f.outline}`).toBe(true);
  await page.screenshot({ path: info.outputPath('forced-colors-focus.png') });
});
