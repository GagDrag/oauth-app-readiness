// "Did you mean GitHub?": a near miss of a known name asks before the bot check and before any request that can spend.
// The owner's typo was "Patreoen", but Patreon is in neither the library nor Composio's toolkits, so this uses a typo of a
// hand-checked guide that every database has. Nothing spends: the bot check script is a stub that never passes, and
// /api/generate is aborted in case anything reaches it.
import { expect, test, type Page } from '@playwright/test';

/** Stubs the status and the bot check (passing at once when asked to), aborts /api/generate unless answer says otherwise,
 * and returns how many times anything asked for it, with each request body. */
async function stub(page: Page, o: { passes?: boolean; answer?: (body: { keep?: boolean }) => object | null } = {}) {
  const generate = { calls: 0, bodies: [] as unknown[] };
  await page.route('**/api/status', (r) => r.fulfill({ json: { ok: true, turnstile_site_key: 'e2e-stub', generation: 'open', reason: '' } }));
  const render = o.passes ? 'function (el, opts) { setTimeout(function () { opts.callback("e2e-token"); }, 0); return "e2e"; }' : 'function () { return "e2e"; }';
  await page.route('https://challenges.cloudflare.com/turnstile/**', (r) =>
    r.fulfill({ contentType: 'text/javascript', body: `window.turnstile = { render: ${render}, remove: function () {} };` }),
  );
  await page.route('**/api/generate', (r) => {
    generate.calls++;
    const body = r.request().postDataJSON();
    generate.bodies.push(body);
    const json = o.answer?.(body);
    return json ? r.fulfill({ status: 400, json }) : r.abort();
  });
  return generate;
}
const noSideScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

test('a typo asks "Did you mean" first, on home and on a direct /new visit, and each choice does what it says', async ({ page }) => {
  const generate = await stub(page);

  // Home: the question, announced in the hint's status line, and no run; the keyboard reaches the choice.
  await page.goto('/');
  await expect(page.locator('#library-caption')).toHaveText(/^\d+ of \d+ apps$/);
  const input = page.getByLabel('App name or URL');
  await input.fill('Githb');
  await input.press('Enter');
  await expect(page.locator('.ask .hint[role="status"]')).toHaveText('Did you mean GitHub?');
  await expect(page.getByRole('button', { name: 'Keep “Githb”' })).toBeVisible();
  expect(new URL(page.url()).pathname).toBe('/');
  await expect(page.locator('.empty')).toBeHidden(); // one message at a time: no "No app in the library matches" below
  expect(await noSideScroll(page)).toBe(true);
  // Keep, from the keyboard: the question goes, focus comes back to the search box, and nothing starts without a token.
  await page.keyboard.press('Tab'); // Get the guide
  await page.keyboard.press('Tab'); // Yes, GitHub
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Keep “Githb”' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Keep “Githb”' })).toBeHidden();
  await expect(input).toBeFocused();
  expect(new URL(page.url()).pathname).toBe('/');
  // Ask again with a fresh box, then take the suggestion.
  await page.reload();
  await expect(page.locator('#library-caption')).toHaveText(/^\d+ of \d+ apps$/);
  await input.fill('Githb');
  await input.press('Enter');
  await expect(page.locator('.ask .hint[role="status"]')).toHaveText('Did you mean GitHub?');
  await page.keyboard.press('Tab'); // Get the guide
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Yes, GitHub' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/g\/github$/);

  // A direct visit asks the same question, with no bot check yet.
  await page.goto('/new?q=Githb');
  await expect(page.locator('.live-actions')).toContainText('Did you mean GitHub?');
  await expect(page.locator('[aria-live="polite"]')).toHaveText('Did you mean GitHub?');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Guide for Githb');
  await expect(page.getByText('Complete the bot check to start.')).toBeHidden();
  expect(await noSideScroll(page)).toBe(true);
  expect(generate.calls, 'no run before a choice').toBe(0);
  // Keeping the name shows the bot check for the name as typed (not clicked: the stub never passes).
  await page.getByRole('button', { name: 'Keep “Githb”' }).click();
  await expect(page.getByText('Complete the bot check to start.')).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Generating a guide for Githb');
  await expect(page.locator('.live-actions')).toBeHidden();
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();

  // Choosing the suggestion opens the library guide, which costs nothing.
  await page.goto('/new?q=Githb');
  await page.getByRole('button', { name: 'Yes, GitHub' }).click();
  await expect(page).toHaveURL(/\/g\/github$/);
  // The stub never passes, so even Keep started no run.
  expect(generate.calls).toBe(0);
});

// The owner's "notionn" of 7 December ran without the question, so the Worker asks too: a request without keep is refused
// before the bot check, and the browser sends keep only after Keep. The direct call spends nothing: the Worker refuses it
// before the bot check, and without a token it could not pass that either.
test('the Worker refuses a near miss sent without keep, and /new asks its question with the same two buttons', async ({ page }) => {
  const direct = await page.request.post('/api/generate', { data: { query: 'Githb' } });
  expect(direct.status()).toBe(400);
  expect(await direct.json()).toEqual({ error: 'did_you_mean', message: 'Did you mean GitHub? Reload the page to choose.', name: 'GitHub', typed: 'Githb' });

  // A page that did not ask (here a name this bundle knows no typo for) gets the Worker's question, not an error.
  const generate = await stub(page, { passes: true, answer: (b) => (b.keep ? null : { error: 'did_you_mean', message: 'Did you mean GitHub? Reload the page to choose.', name: 'GitHub', typed: 'Patreon' }) });
  await page.goto('/new?q=Patreon');
  await expect(page.locator('.live-actions')).toContainText('Did you mean GitHub?');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Guide for Patreon');
  await expect(page.locator('[role="alert"]')).toHaveCount(0);
  await expect(page.locator('.run-slot')).toBeHidden(); // no run panel: nothing ran
  // Keep: a fresh bot check, then the same name with keep.
  await page.getByRole('button', { name: 'Keep “Patreon”' }).click();
  await expect(page.locator('.live-actions[role="alert"]')).toContainText('Could not reach the site'); // the stub aborts the kept run
  expect(generate.bodies).toEqual([
    { query: 'Patreon', turnstile: 'e2e-token', keep: false },
    { query: 'Patreon', turnstile: 'e2e-token', keep: true },
  ]);

  // Yes, from the Worker's question: the library guide, and no further request.
  await page.goto('/new?q=Patreon');
  await page.getByRole('button', { name: 'Yes, GitHub' }).click();
  await expect(page).toHaveURL(/\/g\/github$/);
  expect(generate.calls).toBe(3);

  // Home sends keep only after Keep: an ordinary name without it, a kept typo with it.
  await page.goto('/');
  await expect(page.locator('#library-caption')).toHaveText(/^\d+ of \d+ apps$/);
  const input = page.getByLabel('App name or URL');
  await input.fill('Patreon');
  await input.press('Enter');
  await expect(page).toHaveURL(/\/new\?q=Patreon$/);
  await expect.poll(() => generate.calls).toBe(4);
  await page.goto('/');
  await expect(page.locator('#library-caption')).toHaveText(/^\d+ of \d+ apps$/);
  await input.fill('Githb');
  await input.press('Enter');
  await page.getByRole('button', { name: 'Keep “Githb”' }).click();
  await expect(page).toHaveURL(/\/new\?q=Githb$/);
  await expect.poll(() => generate.calls).toBe(5);
  expect(generate.bodies.slice(3)).toEqual([
    { query: 'Patreon', turnstile: 'e2e-token', keep: false },
    { query: 'Githb', turnstile: 'e2e-token', keep: true },
  ]);
});
