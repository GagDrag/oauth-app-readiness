import { describe, expect, it } from 'vitest';
import { claimsOf, Guide, type GuideDraft } from '../shared/guide';
import { assemble } from './assemble';
import type { ResearchClaim } from './research';

const claims: ResearchClaim[] = [
  { id: 'c1', section: 'limited', text: 'Unlisted apps are throttled.', level: 'docs', citations: [{ url: 'https://docs.slack.dev/a', cited_text: 'limited to 1 request per minute' }] },
  { id: 'c2', section: 'gotchas', text: 'A blog says X.', level: 'community', citations: [{ url: 'https://blog.example.com/x', cited_text: 'x' }] },
  { id: 'c3', section: 'cost', text: 'Uncited fact.', level: 'unverified', citations: [] },
];
const dc = (text: string, refs: string[]) => ({ text, refs });
const stage = (band: string) => ({ band, time: dc('soon', ['c1']), conditions: [] });

function draft(over: Partial<GuideDraft> = {}): GuideDraft {
  return {
    summary: dc('Slack is easy to start and slow to list.', ['c1']),
    tracks: [
      {
        name: 'Default scopes',
        scopes: ['channels:history'],
        difficulty: 'review_for_public_use',
        cost_to_unlimited: 'none',
        stages: { own_account: stage('minutes'), limited: stage('minutes'), unlimited: stage('months') },
        traction_gate: [dc('Needs 10 active workspaces.', ['c1', 'c2'])],
      },
    ],
    composio: { today: dc('Use the managed app.', []), move_when: dc('When you need your branding.', ['c9']), own_vs_managed: dc('Moving off forces reconnects.', ['c3']) },
    cost: [],
    listing: [],
    customer_approval: [],
    steps: [{ actor: 'you', stage: 'own_account', time: 'minutes', claim: dc('Create the app.', ['c1']) }],
    requirements: [],
    gotchas: [dc('Blog warning.', ['c2'])],
    upcoming: [],
    blockers: [],
    agent_can: [],
    ...over,
  } as GuideDraft;
}

const info = { slug: 'slack', app: 'Slack', toolkit: 'slack', today: '2026-12-06', model: 'claude-sonnet-5-5', cost_usd: 0.2, seconds: 47, official_domains: ['docs.slack.dev', 'composio.dev'] };
const notFound = [{ section: 'cost', what: 'Listing fee', checked: ['https://docs.slack.dev/b'] }];

describe('assemble', () => {
  const g = assemble(draft(), claims, notFound, info);
  const at = (path: string) => claimsOf(g).find((f) => f.path === path)!.claim;

  it('takes text from the draft and sources and quotes from the research claims', () => {
    expect(g.body.summary).toEqual({
      text: 'Slack is easy to start and slow to list.',
      level: 'docs',
      sources: [{ url: 'https://docs.slack.dev/a', quote: 'limited to 1 request per minute' }],
      checked_on: '2026-12-06',
      verify: 'pending',
    });
    expect(at('/body/gotchas/0')).toMatchObject({ level: 'community', sources: [{ url: 'https://blog.example.com/x', quote: 'x' }] });
  });

  it('gives a claim with several refs the weakest level and all their sources', () => {
    const c = g.body.tracks[0].traction_gate[0];
    expect(c.level).toBe('community');
    expect(c.sources.map((s) => s.url)).toEqual(['https://docs.slack.dev/a', 'https://blog.example.com/x']);
  });

  it('drops unknown refs; with none left the claim is unverified with no_source', () => {
    expect(g.body.composio.move_when).toMatchObject({ level: 'unverified', sources: [], verify: 'no_source' });
    expect(g.body.composio.today).toMatchObject({ level: 'unverified', sources: [], verify: 'no_source' });
    expect(g.body.composio.own_vs_managed).toMatchObject({ level: 'unverified', sources: [], verify: 'no_source' });
  });

  it('builds meta in code', () => {
    expect(g.meta).toEqual({
      schema_version: 1,
      slug: 'slack',
      app: 'Slack',
      toolkit: 'slack',
      composio_status: 'managed_caveat',
      badge: 'agent_generated',
      checked_on: '2026-12-06',
      not_found: notFound,
      field_notes: [],
      official_domains: ['docs.slack.dev', 'composio.dev'],
      run: { model: 'claude-sonnet-5-5', cost_usd: 0.2, seconds: 47 },
    });
  });

  it('gives not_in_composio to an app without a toolkit', () => {
    expect(assemble(draft(), claims, [], { ...info, slug: 'acme', app: 'Acme', toolkit: '' }).meta.composio_status).toBe('not_in_composio');
  });

  it('passes Guide.parse and never holds tested', () => {
    expect(() => Guide.parse(g)).not.toThrow();
    expect(claimsOf(g).some((f) => f.claim.level === 'tested')).toBe(false);
  });

  it('cannot be pushed to tested by a research claim', () => {
    const sneaky = [{ ...claims[0], level: 'tested' as never }];
    const out = assemble(draft(), sneaky, [], info);
    expect(claimsOf(out).some((f) => f.claim.level === 'tested')).toBe(false);
  });

  it('fills empty draft text so the guide stays valid', () => {
    const out = assemble(draft({ summary: dc('  ', []) }), claims, [], info);
    expect(out.body.summary.text).toBe('Not found.');
  });

  it('throws a Zod error when the body breaks a guide rule', () => {
    expect(() => assemble(draft({ tracks: [] }), claims, [], info)).toThrow(/1 to 4 tracks/);
  });
});
