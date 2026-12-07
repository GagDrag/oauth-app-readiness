import { BetaMessageStream } from '@anthropic-ai/sdk/lib/BetaMessageStream';
import type Anthropic from '@anthropic-ai/sdk';
import { describe, expect, it } from 'vitest';
import { RunError } from './run';
import { writeDraft, type WriteInput } from './write';

// One fake streamed reply per stream() call: a single text block and a stop_reason.
function reply(text: string, stop: string) {
  const ev = [
    { type: 'message_start', message: { id: 'm', type: 'message', role: 'assistant', model: 'claude-sonnet-5-5', content: [], container: null, stop_reason: null, stop_sequence: null, usage: { input_tokens: 1000, output_tokens: 1 } } },
    { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } },
    { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text } },
    { type: 'content_block_stop', index: 0 },
    { type: 'message_delta', delta: { stop_reason: stop, stop_sequence: null }, usage: { input_tokens: 1000, output_tokens: 500 } },
    { type: 'message_stop' },
  ];
  return ev.map((e) => JSON.stringify(e)).join('\n') + '\n';
}

function fake(replies: string[]) {
  const calls: any[] = [];
  const logs: [string, unknown][] = [];
  const anthropic = {
    beta: {
      messages: {
        stream: (params: any) => {
          calls.push(params);
          const body = replies.shift()!;
          return BetaMessageStream.fromReadableStream(new ReadableStream({ start: (c) => (c.enqueue(new TextEncoder().encode(body)), c.close()) }));
        },
      },
    },
  } as unknown as Anthropic;
  return { deps: { anthropic, fetch, now: Date.now, log: (m: string, d?: unknown) => void logs.push([m, d]) }, calls, logs };
}

const input: WriteInput = { app: 'Acme', composio_status: 'own_app_needed', claims: [{ id: 'c1', section: 'cost', level: 'docs', text: 'Free.', citations: [] }], notFound: [] };
const dc = { text: 'x', refs: [] };
const stage = { band: 'unknown', time: dc, conditions: [] };
const validDraft = {
  summary: dc,
  tracks: [{ name: 'Default', scopes: [], difficulty: 'self_serve', cost_to_unlimited: 'none', stages: { own_account: stage, limited: stage, unlimited: stage }, traction_gate: [] }],
  composio: { today: dc, move_when: dc, own_vs_managed: dc },
  cost: [], listing: [], customer_approval: [], steps: [], requirements: [], gotchas: [], upcoming: [], blockers: [], agent_can: [],
};

describe('writeDraft number guard', () => {
  const claims: WriteInput['claims'] = [
    { id: 'c1', section: 'listing', level: 'docs', text: 'The preliminary review takes up to 10 business days and the functional review up to 10 weeks.', citations: [{ url: 'https://docs.slack.dev/r', cited_text: 'up to 10 weeks for new submissions' }] },
    { id: 'c2', section: 'traction_gate', level: 'docs', text: 'Submissions need a minimum number of active installs.', citations: [{ url: 'https://docs.slack.dev/c', cited_text: 'installed on 10 or more active workspaces' }] },
    { id: 'c3', section: 'limited', level: 'docs', text: 'Marketplace apps get up to 1000 objects per request.', citations: [] },
    { id: 'c4', section: 'traction_gate', level: 'docs', text: 'The minimum was cut to 5 workspaces in 2025.', citations: [] },
    { id: 'c5', section: 'steps', level: 'docs', text: 'Apps use OAuth 2.0 (3LO) and need an app icon of 1024x1024 pixels.', citations: [] },
    { id: 'c6', section: 'limited', level: 'docs', text: 'An unlisted app can be installed in up to 50 accounts, and each plan includes 5 GB of egress.', citations: [] },
    { id: 'c7', section: 'limited', level: 'docs', text: 'Before review, up to 25 workspaces can install the app. Review takes 10 business days.', citations: [] },
    { id: 'c8', section: 'upcoming', level: 'docs', text: 'The old API stops working on March 15, 2026 and the legacy endpoint was retired in Q1 2026.', citations: [] },
    { id: 'c9', section: 'limited', level: 'docs', text: 'Up to 2,000 users can connect, and tokens expire after 60 days.', citations: [] },
    { id: 'c10', section: 'cost', level: 'docs', text: 'The free plan allows 100k requests per month.', citations: [] },
  ];
  const withText = (summary: { text: string; refs: string[] }, gotchas: { text: string; refs: string[] }[] = []) => ({ ...validDraft, summary, gotchas });

  async function guard(draft: unknown) {
    const { deps, logs } = fake([reply(JSON.stringify(draft), 'end_turn')]);
    const out = await writeDraft({ ...input, claims }, deps);
    return { draft: out.draft, logs: logs.filter(([m]) => m.includes('number')) };
  }

  it('replaces a claim whose numbers are not in its sources with the research text, and logs it', async () => {
    const { draft, logs } = await guard(withText({ text: 'Review takes up to 1 week, then up to 7 weeks.', refs: ['c1'] }));
    expect(draft.summary).toEqual({ text: claims[0].text, refs: ['c1'] });
    expect(logs).toHaveLength(1);
  });

  it('accepts numbers found in the cited quotes, any case and spacing, and the same number written with a thousands comma', async () => {
    const ok = withText({ text: 'Review takes up to 10 Business   days, then 10 weeks.', refs: ['c1'] }, [
      { text: 'Up to 1,000 objects per request.', refs: ['c3'] },
      { text: 'Install on 10 or more workspaces.', refs: ['c2'] },
    ]);
    const { draft, logs } = await guard(ok);
    expect(draft).toEqual(ok);
    expect(logs).toHaveLength(0);
  });

  it('catches a unit the writer changed: 10 days against 10 business days', async () => {
    const { draft, logs } = await guard(withText({ text: 'The preliminary review takes up to 10 days.', refs: ['c1'] }));
    expect(draft.summary.text).toBe(claims[0].text);
    expect(logs[0][1]).toMatchObject({ missing: ['10 days'] });
  });

  it('catches a changed word after the number even when the meaning is close (no exceptions)', async () => {
    const { draft } = await guard(withText({ text: 'You need 10 active workspaces first.', refs: ['c2'] }));
    expect(draft.summary.text).toBe(claims[1].text);
  });

  it('catches a number taken from the wrong claim', async () => {
    const { draft } = await guard(withText({ text: 'Install on 5 active workspaces first.', refs: ['c2'] }));
    expect(draft.summary.text).toBe(claims[1].text);
  });

  it('keeps the sentences whose numbers are supported and drops the others, so the text stays short', async () => {
    const { draft } = await guard(withText({ text: 'Review takes up to 10 weeks. You need 7 active workspaces.', refs: ['c1', 'c2'] }));
    expect(draft.summary.text).toBe('Review takes up to 10 weeks.');
  });

  it('falls back to the first referenced claim, not all of them joined, when no sentence survives', async () => {
    const { draft } = await guard(withText({ text: 'Needs 3 workspaces and 2 weeks.', refs: ['c2', 'c4'] }));
    expect(draft.summary.text).toBe(claims[1].text);
  });

  it('falls back to the first referenced claim when the first sentence fails, so a sentence never loses its context', async () => {
    const { draft } = await guard(withText({ text: 'Most apps are approved in 3 days. Apps with restricted scopes are not.', refs: ['c1'] }));
    expect(draft.summary.text).toBe(claims[0].text);
  });

  it.each([
    ['a function word that can introduce a unit (10 of against 10 business days)', 'Up to 10 of your customers can install it before review.', 'c7'],
    ['an ordinal (31st against 15)', 'The old API stops working on March 31st, 2026.', 'c8'],
    ['a quarter (Q3 against Q1)', 'The legacy endpoint was retired in Q3 2026.', 'c8'],
    ['a year-shaped count (2000 requests against 2,000 users)', 'Up to 2000 requests per day.', 'c9'],
    ['a unit outside the list (6mo against 60 days)', 'Tokens expire after 6mo.', 'c9'],
    ['"or" before a unit (10 or more weeks against 10 business days)', 'Review takes 10 or more weeks.', 'c7'],
    ['"or" before a count (25 or fewer users against 25 workspaces)', 'Up to 25 or fewer users can install it before review.', 'c7'],
    ['the word after a glued unit (100k users against 100k requests)', 'The free plan allows 100k users.', 'c10'],
  ])('fires on %s', async (_, text, ref) => {
    const { draft, logs } = await guard(withText({ text, refs: [ref] }));
    expect(draft.summary.text).toBe(claims.find((c) => c.id === ref)!.text);
    expect(logs).toHaveLength(1);
  });

  it('does not fire on identifiers (3LO, 1024x1024), a function word after a number, or a year before a word', async () => {
    const ok = withText({ text: 'In 2025 Acme cut the minimum to 5 workspaces.', refs: ['c4'] }, [
      { text: 'Use 3LO apps with a 1024x1024 icon.', refs: ['c5'] },
      { text: 'Up to 50 with no listing.', refs: ['c6'] },
    ]);
    const { draft, logs } = await guard(ok);
    expect(draft).toEqual(ok);
    expect(logs).toHaveLength(0);
  });

  it('accepts a glued unit with the same word after it (100k requests)', async () => {
    const ok = withText({ text: 'The free plan allows 100k requests per month.', refs: ['c10'] });
    expect((await guard(ok)).draft).toEqual(ok);
  });

  it('still checks a unit written against the number (50GB against 5 GB)', async () => {
    const ok = withText({ text: 'Each plan includes 5GB of egress.', refs: ['c6'] });
    expect((await guard(ok)).draft).toEqual(ok);
    const { draft } = await guard(withText({ text: 'Each plan includes 50GB of egress.', refs: ['c6'] }));
    expect(draft.summary.text).toBe(claims[5].text);
  });

  it('leaves claims without refs or without numbers alone', async () => {
    const ok = withText({ text: 'Allow 4 weeks.', refs: [] }, [{ text: 'Review is manual.', refs: ['c1'] }]);
    expect((await guard(ok)).draft).toEqual(ok);
  });
});

describe('writeDraft', () => {
  it('returns the parsed draft and the cost, and sends the claim table as JSON with the structured-output schema', async () => {
    const { deps, calls } = fake([reply(JSON.stringify(validDraft), 'end_turn')]);
    const out = await writeDraft(input, deps);
    expect(out.draft).toEqual(validDraft);
    expect(out.costUsd).toBeCloseTo((1000 * 2 + 500 * 10) / 1e6, 9);
    expect(calls[0].output_config.format.type).toBe('json_schema');
    expect(calls[0].tools).toBeUndefined();
    expect(JSON.parse(calls[0].messages[0].content).claims[0]).toEqual({ id: 'c1', section: 'cost', level: 'docs', text: 'Free.' });
  });

  it('a refusal is an error that is not retryable and carries the cost', async () => {
    const { deps } = fake([reply('', 'refusal')]);
    const err = await writeDraft(input, deps).catch((e) => e);
    expect(err).toBeInstanceOf(RunError);
    expect(err.retryable).toBe(false);
    expect(err.cost_usd).toBeCloseTo((1000 * 2 + 500 * 10) / 1e6, 9);
  });

  it('max_tokens retries once with a higher limit, then fails', async () => {
    const ok = fake([reply('{"summ', 'max_tokens'), reply(JSON.stringify(validDraft), 'end_turn')]);
    await expect(writeDraft(input, ok.deps)).resolves.toMatchObject({ draft: validDraft });
    expect(ok.calls.map((c) => c.max_tokens)).toEqual([32000, 64000]);

    const bad = fake([reply('{"summ', 'max_tokens'), reply('{"summ', 'max_tokens')]);
    const err = await writeDraft(input, bad.deps).catch((e) => e);
    expect(err).toBeInstanceOf(RunError);
    expect(bad.calls).toHaveLength(2);
  });

  it('a body that fails validation is an error; the Zod message goes to the log, not the user', async () => {
    const { deps, logs } = fake([reply(JSON.stringify({ ...validDraft, tracks: 'nope' }), 'end_turn')]);
    const err = await writeDraft(input, deps).catch((e) => e);
    expect(err).toBeInstanceOf(RunError);
    expect(err.message).not.toMatch(/tracks|expected/i);
    expect(JSON.stringify(logs)).toMatch(/tracks/);
  });
});

describe('writeDraft plain unknowns', () => {
  async function written(draft: unknown, status: WriteInput['composio_status'] = 'managed') {
    const { deps, logs } = fake([reply(JSON.stringify(draft), 'end_turn')]);
    return { draft: (await writeDraft({ ...input, composio_status: status }, deps)).draft, logs };
  }
  const step = (text: string, time = 'minutes') => ({ actor: 'you', stage: 'own_account', time, claim: { text, refs: [] } });

  it('a stage time that says nothing beyond the band becomes the band word "unknown" (a page hides it next to the band); a step gets none', async () => {
    const t = (text: string) => ({ band: 'unknown', time: { text, refs: [] }, conditions: [] });
    const track = { ...validDraft.tracks[0], stages: { own_account: t('Not found.'), limited: t(' '), unlimited: t('unknown: no time is given for the review') } };
    const { draft } = await written({ ...validDraft, tracks: [track], steps: [step('Wait for review.', 'unknown'), step('Fill in the form.', 'not published'), step('Create the app.', '5 minutes')] });
    const s = draft.tracks[0].stages;
    expect([s.own_account.time.text, s.limited.time.text, s.unlimited.time.text]).toEqual(['unknown', 'unknown', 'No time is given for the review']);
    expect(draft.steps.map((x) => x.time)).toEqual(['', '', '5 minutes']);
  });

  it('stores the band word only when the band is unknown: weeks plus a bare "unknown" is blanked, never "Weeks unknown"', async () => {
    const t = (band: string, text: string) => ({ band, time: { text, refs: [] }, conditions: [] });
    const track = { ...validDraft.tracks[0], stages: { own_account: t('minutes', 'TBD'), limited: t('unknown', 'unknown'), unlimited: t('weeks', 'unknown') } };
    const s = (await written({ ...validDraft, tracks: [track] })).draft.tracks[0].stages;
    expect([s.own_account.time.text, s.limited.time.text, s.unlimited.time.text]).toEqual(['', 'unknown', '']);
  });

  it('leaves a not_applicable stage\'s "N/A" alone', async () => {
    const na = { band: 'not_applicable', time: { text: 'N/A', refs: [] }, conditions: [] };
    const { draft } = await written({ ...validDraft, tracks: [{ ...validDraft.tracks[0], stages: { own_account: na, limited: na, unlimited: na } }] });
    expect(draft.tracks[0].stages.limited.time.text).toBe('N/A');
  });

  it('keeps a time that only starts with the word', async () => {
    const t = { band: 'weeks', time: { text: 'Unknowns aside, review takes weeks.', refs: [] }, conditions: [] };
    const { draft } = await written({ ...validDraft, tracks: [{ ...validDraft.tracks[0], stages: { own_account: t, limited: t, unlimited: t } }] });
    expect(draft.tracks[0].stages.unlimited.time.text).toBe('Unknowns aside, review takes weeks.');
  });
});

describe('writeDraft Composio status check', () => {
  const step = (text: string) => ({ actor: 'you', stage: 'own_account', time: 'minutes', claim: { text, refs: [] } });
  // Real steps from stored guides (the reviewer's cases on pull request #53).
  const REAL = {
    procore: "Add the redirect URI in the developer portal. Use the default redirect URI from the auth fields on Composio's toolkit page and confirm the auth config form shows the same one.",
    bamboohr: "Use the default redirect URI from the auth fields on Composio's toolkit page. Confirm the auth config form shows the same one, and register it exactly.",
    shopify: 'Copy the client ID and secret from the Dev Dashboard into a new Composio auth config. They are only shown in the dashboard. Check that the redirect URI the form shows is the one in the app version, and remove the default scopes your tools do not need.',
    github: 'In Composio, create a GitHub auth config with your own client ID and secret. Check that the redirect URI the form shows is the callback URL in the GitHub app, and remove the default scopes your tools do not need.',
    jira: 'Create a Jira auth config in Composio with your own client ID and secret. Check that the redirect URI the form shows is the callback URL you set, and remove any scope you did not add on Permissions.',
    linear: 'Create a Linear auth config in Composio with your client ID and secret. Check that the redirect URI the form shows is the one in the OAuth app, and remove the default scopes your tools do not need.',
  };
  const OWN = 'Create the app in the developer portal.';
  const NONE = 'Composio has no managed OAuth app for this app, so create your own and use it in an auth config.';
  const MANAGED_STEP = "Use Composio's managed app today.";
  async function stepsFor(status: WriteInput['composio_status'], texts: string[]) {
    const { deps, logs } = fake([reply(JSON.stringify({ ...validDraft, steps: texts.map(step) }), 'end_turn')]);
    const out = await writeDraft({ ...input, composio_status: status }, deps);
    return { texts: out.draft.steps.map((s) => s.claim.text), logs: logs.filter(([m]) => m.includes('Composio status')) };
  }

  it('an app not in Composio loses every step that names Composio, whole, with no fragment left', async () => {
    const { texts, logs } = await stepsFor('not_in_composio', [REAL.procore, REAL.shopify, REAL.github, REAL.jira, REAL.linear, OWN]);
    expect(texts).toEqual([OWN]);
    expect(logs).toHaveLength(5);
  });

  it('a no-app toolkit loses the toolkit-page step whole (bamboohr), and keeps an auth config step', async () => {
    expect((await stepsFor('no_app', [REAL.bamboohr, REAL.github, MANAGED_STEP, OWN])).texts).toEqual([REAL.github, OWN]);
  });

  it('an own-app toolkit keeps the toolkit page, the auth config and a step that says there is no managed app; loses a managed-app step', async () => {
    expect((await stepsFor('own_app_needed', [REAL.bamboohr, REAL.github, NONE, MANAGED_STEP, OWN])).texts).toEqual([REAL.bamboohr, REAL.github, NONE, OWN]);
  });

  // The five phrasings the second look at #53 found dropped: a step that only says there is no managed app must survive.
  it.each([
    'Composio does not offer a managed app here, so register your own OAuth app.',
    "Composio doesn't provide a managed app, so register your own OAuth app.",
    'Composio lacks a managed app for this provider, so register your own OAuth app.',
    'Since a managed app is not available, register your own OAuth app.',
    'A managed app is not offered by Composio, so register your own OAuth app.',
  ])('an own-app toolkit keeps a step that says there is no managed app: %s', async (text) => {
    expect((await stepsFor('own_app_needed', [text])).texts).toEqual([text]);
  });

  it('saying an app is not in Composio is not a step about Composio for a no-app toolkit either', async () => {
    expect((await stepsFor('no_app', ['There is no managed app to move off, so register your own client.'])).texts).toHaveLength(1);
  });

  it.each(['managed', 'managed_caveat'] as const)('%s keeps every step', async (status) => {
    const all = [...Object.values(REAL), MANAGED_STEP, OWN];
    const { texts, logs } = await stepsFor(status, all);
    expect(texts).toEqual(all);
    expect(logs).toEqual([]);
  });
});
