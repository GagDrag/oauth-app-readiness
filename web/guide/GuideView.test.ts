import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { claimsOf, Guide, type Status } from '../../shared/guide';
import { toAgentBrief } from '../lib/brief';
import { NO_TIME, NOT_IN_COMPOSIO, RECONNECT, shareText, SUMMARY_LABEL } from '../lib/labels';
import { toMarkdown } from '../lib/markdown';
import { claim, testGuide, withBody } from '../lib/test-guide';
import GuideView from './GuideView';

const html = (g: Guide) => renderToStaticMarkup(createElement(MemoryRouter, null, createElement(GuideView, { guide: g })));
const withStatus = (composio_status: Status) => Guide.parse({ ...testGuide, meta: { ...testGuide.meta, composio_status } });
/** The test guide with its first `confirmed` claims confirmed, the next `unreachable` not re-checkable, the rest pending. */
const verified = (confirmed: number, unreachable: number) => {
  const g = structuredClone(testGuide);
  const sourced = claimsOf(g).filter(({ claim: c }) => c.sources.some((s) => s.url.startsWith('http')));
  sourced.forEach(({ claim: c }, i) => (c.verify = i < confirmed ? 'confirmed' : i < confirmed + unreachable ? 'unreachable' : 'pending'));
  return g;
};

describe('the verified share names the claims the verifier could not re-check', () => {
  it('adds the count when there are any, and keeps "N of M claims confirmed" first', () => {
    const g = verified(1, 3);
    const text = shareText(g);
    expect(text).toMatch(/^1 of \d+ claims confirmed, 3 could not be re-checked$/);
    expect(html(g)).toContain(text);
    expect(toMarkdown(g).split('\n')[2]).toContain(`· ${text} ·`);
    expect(toAgentBrief(g)).toContain(text);
  });

  it('says nothing more when every claim was reached', () => {
    expect(shareText(verified(2, 0))).toMatch(/^2 of \d+ claims confirmed$/);
  });
});

describe('a stage card never repeats its band: it shows the time text, or says what is missing', () => {
  const stageTimes = (g: Guide) => [...html(g).matchAll(/<span class="stage-time">([^<]*)<\/span>/g)].map((m) => m[1]);
  const unknown = (text: string) => {
    const g = structuredClone(testGuide);
    g.body.tracks[0].stages.own_account = { band: 'unknown', time: claim(text), conditions: [] };
    return g;
  };

  it.each(['unknown', 'Unknown.', 'Not found.', ''])('says once what is missing for %j under Unknown, in the card and the stage list', (text) => {
    const g = unknown(text);
    expect(stageTimes(g)).toEqual([NO_TIME, 'No limited stage.', 'A few days of review.']);
    const full = html(g).split('id="sec-verdict"')[1];
    expect(full).toContain(`Your own account (Unknown):</strong> ${NO_TIME}`);
    expect(html(g)).not.toMatch(/Unknown\)?:?(<\/strong>)? unknown/i);
  });

  it('shows the hand-written card sentence of a stage in place of its first sentence, with a link to the rest', () => {
    const g = structuredClone(testGuide);
    g.body.tracks[0].stages.unlimited.time = { ...claim('Review takes up to 10 days for the first pass, and is not guaranteed.'), card: 'Review takes up to 10 days for the first pass.' };
    const stage = html(Guide.parse(g)).match(/<li class="stage band-days">.*?<\/li>/)![0];
    expect(stage).toContain('Review takes up to 10 days for the first pass. <a class="more" href="#sec-verdict">More below</a>');
  });

  it('shows no step time that says nothing ("You must do unknown")', () => {
    const steps = testGuide.body.steps.map((s) => ({ ...s, time: 'unknown' }));
    expect(html(withBody({ steps }))).not.toContain('<span class="time">unknown</span>');
  });

  it('keeps a time text that says more', () => {
    expect(stageTimes(unknown('The docs give no time.'))[0]).toBe('The docs give no time.');
    expect(stageTimes(testGuide)).toEqual(['About 5 minutes.', 'No limited stage.', 'A few days of review.']);
  });
});

// Every stored guide and the reviewer's live Procore guide (old writer: every stage and step time "unknown").
describe('no stored guide prints a band or an actor followed by a bare unknown, on the page, in the Markdown or in the brief', () => {
  const dirs = ['data/guides', 'data/batch/guides'];
  const files = dirs.flatMap((d) => readdirSync(d).filter((f) => f.endsWith('.json')).map((f) => `${d}/${f}`)).concat('agent/fixtures/guide-procore-live.json');
  const BAD = /(Unknown|Minutes|Hours|Days|Weeks|Months|No such stage)\)?:? ([Uu]nknown|Not found\.)|(Agent can do|You must do|Wait),? (unknown|not published)\b/;
  it.each(files)('%s', (f) => {
    const g = Guide.parse(JSON.parse(readFileSync(f, 'utf8')));
    const page = html(g).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    const at = page.search(BAD);
    expect(at < 0 ? undefined : page.slice(at - 120, at + 60)).toBeUndefined();
    expect(toMarkdown(g).match(BAD)?.[0]).toBeUndefined();
    expect(toAgentBrief(g)).not.toMatch(/, (unknown|not published)\)|\((unknown|not published)\)/i);
  });
});

// Stored agent drafts written before the writer's Composio check (pull request #53) still hold steps their status rules out.
describe('a stored agent draft shows no step its Composio status rules out, on the page, in the Markdown or in the brief', () => {
  const stale = /toolkit page|auth fields on Composio/;
  it.each(['data/batch/guides/apollo_mcp.json', 'data/batch/guides/mixpanel_mcp.json', 'agent/fixtures/guide-procore-live.json'])('%s', (f) => {
    const g = Guide.parse(JSON.parse(readFileSync(f, 'utf8')));
    expect(g.body.steps.some((s) => stale.test(s.claim.text))).toBe(true); // the stored step is still there
    const steps = html(g).split('id="sec-steps"')[1]?.split('<section id="sec-')[0] ?? '';
    expect(steps).not.toMatch(stale);
    expect(toMarkdown(g).split('\n').filter((l) => /^- (Agent can do|You must do|Wait)/.test(l)).join('\n')).not.toMatch(stale);
    expect(toAgentBrief(g).split('Steps:')[1]).not.toMatch(stale);
  });
  it('leaves out the stale redirect sentence of apollo_mcp\'s Composio box, and keeps the rest of the claim', () => {
    const g = Guide.parse(JSON.parse(readFileSync('data/batch/guides/apollo_mcp.json', 'utf8')));
    expect(g.body.composio.today.text).toMatch(/auth fields on Composio/); // still stored
    const kept = 'Composio has no managed OAuth app for Apollo MCP, and its auth type is DCR_OAUTH.';
    expect(html(g)).not.toMatch(/auth fields on Composio/);
    expect(html(g)).toContain(`downgraded</span>${kept}</dd>`);
    expect(toMarkdown(g)).not.toMatch(/auth fields on Composio/);
    expect(toMarkdown(g)).toContain(`- Today: ${kept} (Unverified`);
  });
  it('shows no Composio line whose every sentence is ruled out, and keeps a hand-checked box whole', () => {
    const body = withBody({ composio: { ...testGuide.body.composio, move_when: claim("Move off Composio's managed app when you grow.") } });
    const draft: Guide = { ...body, meta: { ...body.meta, badge: 'agent_generated', composio_status: 'own_app_needed' } }; // not parsed: the test guide holds Tested claims
    expect(toMarkdown(draft)).not.toContain('- Move when:');
    expect(html(draft)).not.toContain('Move when');
    const hand = Guide.parse({ ...body, meta: { ...body.meta, badge: 'hand_checked', composio_status: 'own_app_needed' } });
    expect(toMarkdown(hand)).toContain("- Move when: Move off Composio's managed app when you grow.");
  });
  it('keeps every step of a hand-checked guide', () => {
    const steps = testGuide.body.steps.map((s) => ({ ...s, claim: claim("Use Composio's managed app.") }));
    const g = Guide.parse({ ...withBody({ steps }), meta: { ...testGuide.meta, badge: 'hand_checked', composio_status: 'own_app_needed' } });
    expect(toAgentBrief(g).match(/managed app/g)).toHaveLength(3);
  });
});

describe('the Start today on Composio link and the agent brief help', () => {
  it('links the toolkit page in Composio\'s docs only for an app you can connect through Composio today', () => {
    const link = '<a href="https://docs.composio.dev/toolkits/github" rel="noopener noreferrer">Start today on Composio<span class="visually-hidden">: the Testapp toolkit page</span></a>';
    for (const s of ['managed', 'managed_caveat'] as const) expect(html(withStatus(s)), s).toContain(link);
    // An own-app toolkit cannot start today: the same page, named as what it is.
    expect(html(withStatus('own_app_needed'))).toContain('<a href="https://docs.composio.dev/toolkits/github" rel="noopener noreferrer">Composio&#x27;s Testapp toolkit page</a>');
    expect(html(withStatus('own_app_needed'))).not.toContain('Start today');
    for (const s of ['no_app', 'not_in_composio'] as const) expect(html(withStatus(s)), s).not.toContain('Start today');
    // A toolkit with no page in Composio's docs (not in the toolkit list) gets no link.
    expect(html(Guide.parse({ ...testGuide, meta: { ...testGuide.meta, toolkit: 'nosuchtoolkit' } }))).not.toContain('Start today');
  });

  it('puts a closed three-line example under the buttons', () => {
    const help = html(testGuide).match(/<details class="brief-help">.*?<\/details>/)![0];
    expect(help).toContain('<summary>How to use the agent brief</summary>');
    expect(help.match(/<li>/g)).toHaveLength(3);
    expect(help).not.toContain(' open');
  });
});

describe('the reconnect line and the not-in-Composio sentence', () => {
  const count = (s: string, part: string) => s.split(part).length - 1;

  it('shows the reconnect line only for a managed app, in the card and the Composio section', () => {
    for (const s of ['managed', 'managed_caveat'] as const) {
      expect(count(html(withStatus(s)), RECONNECT), s).toBe(2);
      expect(toMarkdown(withStatus(s)), s).toContain(RECONNECT);
    }
    for (const s of ['own_app_needed', 'no_app', 'not_in_composio'] as const) {
      expect(html(withStatus(s)), s).not.toContain(RECONNECT);
      expect(toMarkdown(withStatus(s)), s).not.toContain(RECONNECT);
    }
  });

  it('gives an app not in Composio one sentence in place of Today, Move when and Own OAuth app', () => {
    const page = html(withStatus('not_in_composio'));
    expect(count(page, NOT_IN_COMPOSIO.replace("'", '&#x27;'))).toBe(2);
    expect(page).not.toMatch(/Today|Move when|Own OAuth app or managed app/);
    const md = toMarkdown(withStatus('not_in_composio'));
    expect(md).toContain(NOT_IN_COMPOSIO);
    expect(md).not.toMatch(/- Today:|- Move when:/);
    expect(html(withStatus('own_app_needed'))).toContain('Move when');
  });
});

describe('the verdict card headline', () => {
  const card = (g: Guide) => html(g).split('<div class="guide-actions">')[0];
  const summaryP = (g: Guide) => card(g).match(/<p class="summary">.*?<\/p>/)![0];
  const synthesis = withBody({ summary: { ...claim('Use the managed app now. Your own app needs months of review.'), level: 'unverified', sources: [], verify: 'no_source' } });

  it('labels a summary with no source of its own as the summary of the claims below, with no level chip, here and in the Markdown', () => {
    expect(summaryP(synthesis)).toContain(SUMMARY_LABEL);
    expect(summaryP(synthesis)).not.toContain('chip');
    const verdictInFull = html(synthesis).split('id="sec-verdict"')[1].split('<section')[0];
    expect(verdictInFull).toContain(SUMMARY_LABEL);
    expect(verdictInFull).not.toContain('chip');
    expect(toMarkdown(synthesis)).toContain(`Your own app needs months of review. (${SUMMARY_LABEL})`);
    expect(toMarkdown(synthesis)).not.toContain('review. (Unverified');
  });

  it('labels a hand-checked guide headline as the summary even when it cites a source', () => {
    const hand = Guide.parse({ ...withBody({ summary: { ...claim('Easy to start.'), verify: 'downgraded', level: 'unverified' } }), meta: { ...testGuide.meta, badge: 'hand_checked' } });
    expect(summaryP(hand)).toContain(SUMMARY_LABEL);
    expect(summaryP(hand)).not.toContain('chip');
  });

  it('keeps the level of an agent draft summary that has its own source, with one chip at most', () => {
    const body = withBody({ summary: { ...claim('Easy to start.'), verify: 'downgraded', level: 'unverified' } });
    const sourced: Guide = { ...body, meta: { ...body.meta, badge: 'agent_generated' } }; // not parsed: the test guide holds Tested claims
    expect(summaryP(sourced)).not.toContain(SUMMARY_LABEL);
    expect(summaryP(sourced).match(/class="chip /g)).toHaveLength(1);
    expect(summaryP(sourced)).toContain('Unverified');
  });

  it('shows the first whole sentence, or a link to the section when it is too long, never a cut one', () => {
    expect(summaryP(synthesis)).toContain('Use the managed app now.');
    expect(summaryP(synthesis)).not.toContain('months of review');
    // The rest of the text is not shown, so the card says where it is.
    expect(summaryP(synthesis)).toContain('<a class="more" href="#sec-verdict">More below</a>');
    const long = withBody({ summary: claim(`${'Very long words '.repeat(20)}end.`), composio: { ...testGuide.body.composio, today: claim(`${'Long '.repeat(40)}end.`) } });
    expect(summaryP(long)).toContain('<a class="more" href="#sec-verdict">Read it below</a>');
    expect(card(long)).toContain('<a class="more" href="#sec-composio">Read it below</a>');
    expect(card(long)).not.toContain('…');
  });

  it('adds no link when the card shows the whole text', () => {
    const whole = withBody({ summary: claim('Easy to start.') });
    expect(summaryP(whole)).not.toContain('class="more"');
  });

  it('tests the shown sentence of a stage against its band: no "Minutes / Minutes.", and a link to the rest', () => {
    const g = structuredClone(testGuide);
    g.body.tracks[0].stages.own_account = { band: 'minutes', time: claim('Minutes. Publish the app before verification.'), conditions: [] };
    const stage = card(Guide.parse(g)).match(/<li class="stage band-minutes">.*?<\/li>/)![0];
    expect(stage).not.toContain('Minutes.');
    expect(stage).toContain('<a class="more" href="#sec-verdict">Read it below</a>');
  });

  it('marks a downgraded Composio line on a draft card, never on a hand-checked card', () => {
    const body = withBody({ composio: { ...testGuide.body.composio, today: { ...claim('Managed app works.'), verify: 'downgraded' } } });
    const draft: Guide = { ...body, meta: { ...body.meta, badge: 'agent_generated' } }; // not parsed: the test guide holds Tested claims
    const hand = Guide.parse({ ...body, meta: { ...body.meta, badge: 'hand_checked' } });
    expect(card(draft)).toMatch(/<dd><span class="chip verify verify-downgraded">downgraded<\/span>Managed app works\.<\/dd>/);
    expect(card(hand)).toContain('<dd>Managed app works.</dd>');
    expect(card(hand)).not.toContain('verify-downgraded');
    // The chip stays in the Composio section below.
    expect(html(hand).split('id="sec-composio"')[1]).toContain('verify-downgraded');
  });

  it('lets the card links move focus to their sections', () => {
    expect(html(testGuide)).toContain('<section id="sec-verdict" tabindex="-1">');
    expect(html(testGuide)).toContain('<section id="sec-composio" tabindex="-1">');
  });
});
