// The other pages: home while generation is off, /report with or without an eval run, /method, and an unknown guide.
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import data from '../data/report.json' with { type: 'json' };
import { Report } from '../shared/report';
import batch from '../data/batch/results.json' with { type: 'json' };
import { agentLine, batchLine, draftLine, examples, RUNS_4_AND_5, headline, history, liveRun, RED_TEAM, REVERIFY, runLine, summarize, WHY_NOT_MET } from '../web/report/summary';

const report = Report.parse(data);

test('home shows the generation status from /api/status and no broken widget', async ({ page, request }) => {
  const status = (await (await request.get('/api/status')).json()) as { generation: string; reason: string; turnstile_site_key: string };
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await expect(page.locator('#library-caption')).toBeVisible();
  const paused = page.getByRole('status').filter({ hasText: 'New guides are paused' });
  if (status.generation === 'paused') await expect(paused).toContainText(status.reason || 'the daily spending cap is reached.');
  else await expect(paused).toHaveCount(0);
  // The bot check box is there exactly when the site has a key, and never shows its could-not-load message.
  await expect(page.locator('.turnstile')).toHaveCount(status.turnstile_site_key ? 1 : 0);
  if (!status.turnstile_site_key) await expect(page.locator('iframe')).toHaveCount(0);
  await expect(page.getByRole('alert')).toHaveCount(0);
  expect(errors).toEqual([]);
});

// The bot check is out of sight on home unless it needs the user. Cloudflare's test site keys force each state; the form
// is never submitted, so nothing reaches /api/generate.
const checkStates = [
  ['passes', '1x00000000000000000000AA', ''],
  ['fails', '2x00000000000000000000AB', 'The bot check failed, so a new guide cannot start. Reload the page to try again.'],
  ['needs a click', '3x00000000000000000000FF', 'Complete the bot check below to start a new guide.'],
] as const;
for (const [name, key, line] of checkStates)
  test(`home says what to do when the bot check ${name}`, async ({ page }) => {
    await page.route('**/api/status', (r) => r.fulfill({ json: { ok: true, turnstile_site_key: key, generation: 'open', reason: '' } }));
    await page.goto('/');
    await expect(page.locator('#library-caption')).toBeVisible();
    const form = page.locator('form');
    if (line) await expect(form.getByText(line)).toBeVisible({ timeout: 30_000 });
    else {
      await page.waitForTimeout(3000); // time for the widget to pass
      await expect(form.getByRole('alert')).toHaveCount(0);
      await expect(form.locator('.hint')).toHaveText(''); // the status line only, and empty
    }
    await expect(page.getByText('Wait a moment')).toHaveCount(0);
  });

/** Every number the report data holds, also rounded to 2 places as the page shows USD, and every count and share the page
 * derives from its rows (through the page's own summary functions, so the test types no number of its own). */
const values = (s: string) => (s.replace(/(\d),(?=\d{3}\b)/g, '$1').match(/\d+(?:\.\d+)?/g) ?? []).map(Number); // 1,437 is one number
const allowedNumbers = (extra: number[] = []) => {
  const derived = {
    summary: summarize(report),
    history: history(report),
    head: headline(report.eval_run),
    hand: report.hand_checks.length,
    lead: runLine(liveRun(report)),
    batch: batchLine(batch),
    examples: examples(report),
    guides: new Set(report.hand_checks.map((c) => c.slug)).size,
  };
  const byOutcome = (['confirmed', 'corrected', 'could_not_verify'] as const).map((o) => report.hand_checks.filter((c) => c.outcome === o).length);
  // The typed constants' own numbers; web/report/summary.test.ts pins each one, phrase by phrase, to its source document.
  const typed = values(JSON.stringify([RED_TEAM, RUNS_4_AND_5, REVERIFY, WHY_NOT_MET]));
  return new Set([...values(JSON.stringify(report)), ...values(JSON.stringify(derived)), ...byOutcome, report.field_notes.length, ...typed, ...extra].flatMap((n) => [n, Math.round(n * 100) / 100]));
};
const madeUpNumbers = (text: string, allowed = allowedNumbers()) => values(text).filter((n) => !allowed.has(n));

test('the made-up number check catches a number the report does not hold', () => {
  expect(madeUpNumbers('Spent: 987654.32 USD')).toEqual([987654.32]);
  expect(madeUpNumbers('Spent: 987,654.32 USD')).toEqual([987654.32]); // a thousands comma does not split a number
  expect(madeUpNumbers(`Report updated ${report.updated_on}.`)).toEqual([]);
});

// The site builds data/report.json into its script and does not serve the file, so this reads the copy in the checkout:
// run it from the commit that is deployed.
test('/report shows the report data, or "No data", and no made-up number', async ({ page }) => {
  await page.goto('/report');
  await expect(page.getByRole('heading', { level: 1, name: 'Verification report' })).toBeVisible();
  const head = headline(report.eval_run);
  const headlineText = page.locator('.headline');
  await expect(headlineText).toContainText(`Report updated ${report.updated_on}.`);
  for (const part of [head.verdict, head.note, `Eval run date: ${head.date}.`, `Spent: ${head.spent}.`, `Retries: ${head.retries}.`, `Split votes: ${head.splitVotes}.`, `Dropped judge votes: ${head.droppedVotes}.`])
    await expect(headlineText).toContainText(part);
  const summary = summarize(report);
  const rows = (caption: string) => page.locator(`#${caption} ~ tbody tr`);
  if (!report.eval_run) {
    await expect(headlineText).toContainText('no eval run is recorded yet');
    await expect(headlineText).not.toContainText('USD');
    await expect(page.getByText('No data: the criteria are checked when an eval run is recorded.')).toBeVisible();
  } else {
    await expect(rows('criteria-caption')).toHaveCount(report.eval_run.checks.length);
    for (const c of report.eval_run.checks) await expect(rows('criteria-caption').filter({ hasText: c.check })).toContainText(c.got);
  }
  await expect(page.locator('.fake-run')).toHaveCount(head.fake ? 1 : 0);

  // The summary comes first and reads from the data: the newest live-agent run, through the page's own function.
  const lead = page.locator('.lead');
  await expect(lead).toContainText('The bar is my own.');
  if (liveRun(report)) await expect(lead).toContainText(runLine(liveRun(report)));
  expect(await page.locator('.lead').evaluate((el) => el.compareDocumentPosition(document.querySelector('.headline')!) & Node.DOCUMENT_POSITION_FOLLOWING)).toBeTruthy();
  if (report.runs?.[0]) await expect(page.locator('.run-agent')).toHaveText(agentLine(report.runs[0]));
  const corrected = report.hand_checks.filter((c) => c.outcome === 'corrected').length;
  await expect(page.locator('.log-intro')).toContainText(`Corrected (${corrected} of ${report.hand_checks.length}): the claim was rewritten to say only what the source or my setup attempt shows`);

  // What checking the guides changed: the counts, three corrections with their sources, the batch and the red team.
  await expect(page.getByRole('heading', { level: 2, name: 'What checking the guides changed' })).toBeVisible();
  await expect(page.locator('.examples li')).toHaveCount(3);
  await expect(page.locator('main')).toContainText(batchLine(batch));

  // Earlier runs, newest first, one line each, folded until opened.
  const earlier = history(report);
  if (earlier.length) await expect(page.getByText(`Show the ${earlier.length} earlier runs, failed runs included`)).toBeVisible();
  await expect(rows('history-caption').first()).toBeHidden();
  await expect(rows('history-caption')).toHaveCount(earlier.length);
  for (const [i, r] of earlier.entries()) for (const t of [r.date, r.agent, r.note, r.checks, r.spent]) await expect(rows('history-caption').nth(i)).toContainText(t);

  // The agreement table and the key facts table, with their totals.
  if (summary.apps.length === 0) await expect(page.getByText('No eval rows yet.')).toBeVisible();
  else await expect(rows('agree-caption')).toHaveCount(summary.apps.length);
  await expect(rows('facts-caption')).toHaveCount(summary.facts.apps.length);
  if (summary.facts.apps.length) {
    const t = summary.facts.total;
    await expect(page.locator('#facts-caption ~ tfoot tr td')).toHaveText([t.stated, t.partial, t.missing, t.contradicted, t.not_judged].map(String));
  }

  // The draft counts come from GET /api/guides, read here the same way.
  const drafts = draftLine(await (await page.request.get('/api/guides')).json());
  await expect(page.locator('main')).toContainText(drafts);
  expect(madeUpNumbers(await page.locator('main').innerText(), allowedNumbers(values(drafts))), 'numbers on /report that the report data does not hold').toEqual([]);
});

// Owner, review of #43: a bot check that finishes after Enter must not wipe the refusal of the typed text.
test('home keeps a refusal when the bot check finishes late, and the empty line does not promise a run for refused text', async ({ page }) => {
  await page.route('**/api/status', (r) => r.fulfill({ json: { ok: true, turnstile_site_key: '1x00000000000000000000AA', generation: 'open', reason: '' } }));
  // The widget script arrives 4 s late, so its token lands after the user pressed Enter.
  await page.route('https://challenges.cloudflare.com/**', async (r) => (await new Promise((ok) => setTimeout(ok, 4000)), r.continue()));
  await page.goto('/');
  await expect(page.locator('#library-caption')).toBeVisible();
  const box = page.getByLabel('App name or URL');
  await box.fill('127.0.0.1');
  await box.press('Enter');
  const hint = page.locator('form .hint').first();
  await expect(hint).toHaveText('Type an app name or a URL.');
  await page.waitForTimeout(7000); // the late widget loads and passes
  await expect(hint).toHaveText('Type an app name or a URL.');
  await expect(page.locator('.empty')).toHaveText('No app in the library matches “127.0.0.1”. Type an app name or a URL.');
  await box.fill('zzqq unknown app');
  await expect(page.locator('.empty')).toContainText('Select Get the guide and an agent writes one.');
});

// A one-letter search is refused on home with the plain message: no bot check wait, no run, no request to /api/generate.
test('home refuses a one-letter search with a plain message and starts nothing', async ({ page }) => {
  const runs: string[] = [];
  await page.route('**/api/generate', (r) => (runs.push(r.request().url()), r.abort()));
  await page.goto('/');
  await expect(page.locator('#library-caption')).toBeVisible();
  await page.getByLabel('App name or URL').fill('g');
  await page.getByLabel('App name or URL').press('Enter');
  await expect(page.locator('form').getByRole('status')).toHaveText('Type an app name or a URL.');
  expect(new URL(page.url()).pathname).toBe('/');
  expect(runs).toEqual([]);
});

// Owner, before merge: "on /report at 1280 the Result column is cut off on the right". Every table on /report, with the real
// report data: no cell clips its text, the page does not scroll sideways, and at 1280 every table fits its container.
test('/report tables show every cell whole', async ({ page }) => {
  await page.goto('/report');
  await expect(page.locator('.report table').first()).toBeVisible();
  await page.locator('.report details').evaluateAll((ds) => ds.forEach((d) => ((d as HTMLDetailsElement).open = true)));
  const wide = page.viewportSize()!.width >= 1024;
  const m = await page.evaluate(() => ({
    page: { scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth },
    tables: [...document.querySelectorAll('.report table')].map((t) => {
      const wrap = t.closest('.table-wrap') ?? t.parentElement!;
      return {
        caption: (t.querySelector('caption')?.textContent ?? '').trim().slice(0, 40),
        right: t.getBoundingClientRect().right,
        wrapRight: wrap.getBoundingClientRect().right,
        width: (t as HTMLElement).offsetWidth,
        wrapScroll: wrap.scrollWidth,
        clipped: [...t.querySelectorAll('th, td')].filter((c) => c.scrollWidth > c.clientWidth + 1).map((c) => (c.textContent ?? '').trim().slice(0, 60)),
      };
    }),
  }));
  expect(m.page.scroll, 'page scrolls sideways').toBeLessThanOrEqual(m.page.client);
  for (const t of m.tables) {
    expect(t.clipped, t.caption).toEqual([]);
    // At 1280 a table sits inside its container; on a phone it may scroll, but only inside its own region.
    if (wide) expect(t.right, t.caption).toBeLessThanOrEqual(t.wrapRight + 0.5);
    else expect(t.width, t.caption).toBeLessThanOrEqual(t.wrapScroll);
  }
  // The longest result cell of the newest run (read from the data, so a new run does not break the test).
  const facts = report.eval_run?.checks.find((c) => c.check === 'Key facts stated');
  if (facts) await expect(page.locator('#criteria-caption ~ tbody').getByRole('cell', { name: facts.got, exact: true })).toBeVisible();
});

test('/method loads', async ({ page }) => {
  await page.goto('/method');
  await expect(page.getByRole('heading', { level: 1, name: 'How these guides are made' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Evidence levels' })).toBeVisible();
  // The badge every guide carries is explained, and Hand-checked is kept apart from Tested by us.
  await expect(page.getByRole('heading', { level: 2, name: 'Guide badges' })).toBeVisible();
  await expect(page.getByRole('listitem').filter({ hasText: 'Hand-checked: agents, directed by a person' })).toContainText('not the same as Tested by us');
  await expect(page.getByRole('listitem').filter({ hasText: 'Agent draft, not hand-checked:' })).toContainText('no person checked it against the sources');
  await expect(page.getByRole('listitem').filter({ hasText: 'Agent draft, not hand-checked:' })).toContainText(
    'The newest run of the agent cleared 7 of the 9 checks of my own eval bar (78%), which is stricter than the brief; it missed key facts, 23 of 65 against 46 needed, and stage bands, 31 of 38 against 32 needed. Every run is on the report.',
  );
  // Who built this, in the owner's words, and the verifier section the done banner links to.
  await expect(page.locator('h2:has-text("Who built this") + p')).toContainText('I designed and ran this project.');
  await expect(page.locator('h2:has-text("Who built this") + p')).toContainText('The agent briefs and tickets are kept out of the repo for length and are available on request.');
  await expect(page.locator('h2:has-text("Who built this") + p + p + ul > li')).toHaveCount(5);
  await expect(page.locator('#verifier')).toHaveText('The verifier');
});

test('an unknown guide shows the not-found message', async ({ page }) => {
  await page.goto('/g/no-such-app-e2e');
  await expect(page.getByRole('alert')).toHaveText('There is no guide for that app yet.');
});
