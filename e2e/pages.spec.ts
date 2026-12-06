// The other pages: home while generation is off, /report with or without an eval run, /method, and an unknown guide.
import { expect, test } from '@playwright/test';
import data from '../data/report.json' with { type: 'json' };
import { Report } from '../shared/report';
import { summarize } from '../web/report/summary';

const report = Report.parse(data);

test('home says live generation is not switched on yet and shows no broken widget', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await expect(page.getByRole('status').filter({ hasText: 'not switched on yet' })).toBeVisible();
  await expect(page.locator('#library-caption')).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
  // With no site key there is no bot check to render: no empty widget box, no challenge frame.
  await expect(page.locator('.turnstile')).toHaveCount(0);
  await expect(page.locator('iframe')).toHaveCount(0);
  expect(errors).toEqual([]);
});

/** Numbers in the text that the report data does not hold: every value and digit run in data/report.json (also rounded
 * to 2 places, as the page shows USD), and the counts the page derives from its rows. */
function madeUpNumbers(text: string): string[] {
  const values = (s: string) => (s.match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
  const summary = summarize(report);
  const allowed = new Set([
    ...values(JSON.stringify(report)).flatMap((n) => [n, Math.round(n * 100) / 100]),
    report.evals.length,
    report.field_notes.length,
    ...(['confirmed', 'corrected', 'could_not_verify'] as const).map((o) => report.hand_checks.filter((c) => c.outcome === o).length),
    ...summary.fields.flatMap((f) => [f.agree, f.agree + f.partial + f.disagree]),
  ]);
  return (text.match(/\d+(?:\.\d+)?/g) ?? []).filter((n) => !allowed.has(Number(n)));
}

test('the made-up number check catches a number the report does not hold', () => {
  expect(madeUpNumbers('Spent: 987654.32 USD')).toEqual(['987654.32']);
  expect(madeUpNumbers(`Report updated ${report.updated_on}.`)).toEqual([]);
});

// Reads the data/report.json of this checkout, so run it from the commit that is deployed.
test('/report shows the report data, or "No data", and no made-up number', async ({ page }) => {
  await page.goto('/report');
  await expect(page.getByRole('heading', { level: 1, name: 'Verification report' })).toBeVisible();
  const headline = page.locator('.headline');
  await expect(headline).toContainText(`Report updated ${report.updated_on}.`);
  const run = report.eval_run;
  if (!run) {
    await expect(headline).toContainText('no eval run is recorded yet');
    await expect(headline).toContainText('Eval run date: No data. Spent: No data. Retries: No data. Split votes: No data.');
    await expect(headline).not.toContainText('USD');
    await expect(page.getByText('No data: the criteria are checked when an eval run is recorded.')).toBeVisible();
    await expect(page.locator('.fake-run')).toHaveCount(0);
  } else {
    await expect(headline).toContainText(`${run.passed ? 'Pass' : 'Fail'}.`);
    await expect(headline).toContainText(
      `Eval run date: ${run.run_at.slice(0, 10)}. Spent: ${run.spent_usd.toFixed(2)} USD. Retries: ${run.retries}. Split votes: ${run.split_votes}.`,
    );
    await expect(page.locator('#criteria-caption + thead + tbody tr')).toHaveCount(run.checks.length);
    await expect(page.locator('.fake-run')).toHaveCount(run.fake ? 1 : 0);
  }
  if (report.evals.length === 0) await expect(page.getByText('No eval rows yet.')).toBeVisible();
  else await expect(page.locator('#agree-caption + thead + tbody tr')).toHaveCount(summarize(report).apps.length);

  expect(madeUpNumbers(await page.locator('main').innerText()), 'numbers on /report that the report data does not hold').toEqual([]);
});

test('/method loads', async ({ page }) => {
  await page.goto('/method');
  await expect(page.getByRole('heading', { level: 1, name: 'How these guides are made' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Evidence levels' })).toBeVisible();
});

test('an unknown guide shows the not-found message', async ({ page }) => {
  await page.goto('/g/no-such-app-e2e');
  await expect(page.getByRole('alert')).toHaveText('There is no guide for that app yet.');
});
