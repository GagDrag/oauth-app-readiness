import { describe, expect, it } from 'vitest';
import * as z from 'zod';
import { Guide, GuideDraft, isCut, verifiedShare } from './guide';

// A small valid guide owned by this file, so editing a seed in data/guides/ cannot change these tests (data/data.test.ts checks the seeds).
const day = '2026-12-06';
const claim = (over: object = {}) => ({ text: 'A claim.', level: 'docs', sources: [{ url: 'https://example.com/docs', quote: 'A quote.' }], checked_on: day, verify: 'pending', ...over });
const unsourced = () => claim({ level: 'unverified', sources: [], verify: 'no_source' });
const stage = () => ({ band: 'unknown', time: unsourced(), conditions: [] });
const fixture = (): any => ({
  meta: {
    schema_version: 1,
    slug: 'acme',
    app: 'Acme',
    toolkit: '',
    composio_status: 'not_in_composio',
    badge: 'hand_checked',
    checked_on: day,
    not_found: [{ section: 'cost', what: 'No price list.', checked: ['https://example.com/pricing'] }],
    field_notes: [{ id: '1', date: day, did: 'Created the app', saw: 'It worked', minutes: 3 }],
    run: { model: '', cost_usd: 0, seconds: 0 },
  },
  body: {
    summary: unsourced(),
    tracks: [{ name: 'Default', scopes: [], difficulty: 'self_serve', cost_to_unlimited: 'none', stages: { own_account: stage(), limited: stage(), unlimited: stage() }, traction_gate: [] }],
    composio: { today: unsourced(), move_when: unsourced(), own_vs_managed: unsourced() },
    cost: [],
    listing: [claim({ level: 'community', sources: [{ url: 'https://forum.example.com/t/1', quote: '' }] })],
    customer_approval: [],
    steps: [],
    requirements: [],
    gotchas: [claim()],
    upcoming: [],
    blockers: [],
    agent_can: [],
  },
});
// Each needle matches only the message of the rule under test, so the test fails if that rule is removed.
const rejects = (g: unknown, needle: RegExp) => {
  const r = Guide.safeParse(g);
  expect(r.success).toBe(false);
  expect(r.error!.issues.map((i) => i.message).join('\n')).toMatch(needle);
};

describe('Guide', () => {
  it('accepts the fixture', () => {
    expect(Guide.safeParse(fixture()).error).toBeUndefined();
  });

  it('a guide has 1 to 4 tracks', () => {
    const g = fixture();
    g.body.tracks = [];
    rejects(g, /1 to 4 tracks/);
  });

  it('rule 1: a docs claim needs an http(s) source with a quote', () => {
    const g = fixture();
    g.body.gotchas[0].sources[0].quote = '  ';
    rejects(g, /a docs claim needs/);
  });

  it('rule 2: a community claim needs an http(s) source', () => {
    const g = fixture();
    g.body.listing[0].sources[0].url = '#fn-1';
    rejects(g, /a community claim needs/);
  });

  it('rule 3: an agent-generated guide never holds tested', () => {
    const g = fixture();
    g.meta.badge = 'agent_generated';
    g.body.gotchas[0] = claim({ level: 'tested', sources: [{ url: '#fn-1', quote: '' }] });
    rejects(g, /only a hand-checked guide/);
  });

  it('rule 3: tested needs a #fn- source that matches a field note', () => {
    const g = fixture();
    g.body.gotchas[0] = claim({ level: 'tested', sources: [{ url: '#fn-2', quote: '' }] });
    rejects(g, /matches a field note/);
    g.body.gotchas[0].sources[0].url = '#fn-1';
    expect(Guide.safeParse(g).success).toBe(true);
  });

  it('rule 4: no sources means unverified and no_source', () => {
    const g = fixture();
    g.body.gotchas[0] = claim({ level: 'unverified', sources: [] });
    rejects(g, /a claim with no source/);
  });

  it('rule 5: rejects a javascript: URL', () => {
    const g = fixture();
    g.body.gotchas[0] = claim({ level: 'unverified', sources: [{ url: 'javascript:alert(1)', quote: '' }] });
    rejects(g, /source URLs must be/);
  });

  it('rule 5: a not-found entry names at least one checked http(s) URL', () => {
    const g = fixture();
    g.meta.not_found[0].checked = [];
    rejects(g, /must name at least one checked/);
    const h = fixture();
    h.meta.not_found[0].checked = ['javascript:alert(1)'];
    rejects(h, /must name at least one checked/);
  });

  it('official_domains defaults to empty and holds host names only', () => {
    expect(Guide.parse(fixture()).meta.official_domains).toEqual([]);
    const g = fixture();
    g.meta.official_domains = ['docs.github.com', 'github.com'];
    expect(Guide.parse(g).meta.official_domains).toEqual(['docs.github.com', 'github.com']);
    g.meta.official_domains = ['https://github.com/x'];
    expect(Guide.safeParse(g).success).toBe(false);
  });

  it('rule 6: rejects unknown keys', () => {
    const g = fixture();
    g.body.gotchas[0].confidence = 0.9;
    expect(Guide.safeParse(g).success).toBe(false);
    const h = fixture();
    h.meta.extra = true;
    expect(Guide.safeParse(h).success).toBe(false);
  });
});

describe('verifiedShare', () => {
  it('counts confirmed claims out of claims with an http(s) source', () => {
    const g = Guide.parse(fixture());
    expect(verifiedShare(g)).toEqual({ n: 0, m: 2 });
    g.body.gotchas[0].verify = 'confirmed';
    g.body.summary.verify = 'confirmed'; // no source: never counted
    expect(verifiedShare(g)).toEqual({ n: 1, m: 2 });
  });
});

describe('GuideDraft JSON Schema (structured-output limits)', () => {
  const schema = z.toJSONSchema(GuideDraft) as Record<string, unknown>;
  const nodes: Record<string, unknown>[] = [];
  const walk = (n: unknown) => {
    if (Array.isArray(n)) return n.forEach(walk);
    if (n && typeof n === 'object') {
      nodes.push(n as Record<string, unknown>);
      Object.values(n).forEach(walk);
    }
  };
  walk(schema);
  const objects = nodes.filter((n) => n.type === 'object');

  it('has no optional properties', () => {
    for (const o of objects) expect(Object.keys(o.properties as object).sort()).toEqual([...(o.required as string[])].sort());
  });
  it('sets additionalProperties: false on every object', () => {
    expect(objects.length).toBeGreaterThan(5);
    for (const o of objects) expect(o.additionalProperties).toBe(false);
  });
  it('has no unions over 16 and no nullable types', () => {
    const unions = nodes.filter((n) => n.anyOf || n.oneOf).length;
    expect(unions).toBeLessThanOrEqual(16);
    expect(nodes.filter((n) => Array.isArray(n.type))).toEqual([]);
  });
  it('has no $ref (so no cycles) and no string-length keywords', () => {
    const text = JSON.stringify(schema);
    expect(text).not.toContain('$ref');
    expect(text).not.toMatch(/minLength|maxLength/);
  });
});

describe('isCut: a card sentence is a cut of its claim', () => {
  const text = 'Google estimates 2-3 business days for brand verification and 6 weeks for restricted-scope verification, and says these estimates are not guaranteed. 3 developer reports (2026) took longer: about 2 to 3 months.';
  it.each([
    'Google estimates 6 weeks; 3 developer reports (2026) took about 2 to 3 months.',
    'Google estimates 6 weeks for restricted-scope verification, not guaranteed.',
    'GOOGLE ESTIMATES 6 WEEKS.',
  ])('accepts %j', (card) => expect(isCut(card, text)).toBe(true));
  it.each([
    ['a new word', 'Google estimates 6 weeks at most.'],
    ['words out of order', '6 weeks, Google estimates.'],
    ['"not" cut from its phrase', 'Google says these estimates are guaranteed.'],
    ['a number cut from before its word', 'Google estimates business days for brand verification.'],
    ['a number cut after "to"', 'About 2 to months.'],
    ['an empty card', ' '],
  ])('rejects %s', (_, card) => expect(isCut(card, text)).toBe(false));
  it('drops a whole phrase with a number or "not" in it', () => {
    expect(isCut('Under an hour to a first test connection.', 'Under an hour to a first test connection (not an official number).')).toBe(true);
    expect(isCut('Same day: up to 25 accounts.', 'Same day: once you sign, any HubSpot account can install the app, up to 25 accounts.')).toBe(true);
  });
  // The reviewer's attacks on #58: each drops a limit, a condition or a negation the card keeps the rest of.
  it.each([
    ['"up to" from a limit', 'Marketplace review takes 10 weeks.', 'Months. After 10 active installs, Marketplace review takes up to 10 business days for the first pass and up to 10 weeks for the functional review.'],
    ['"at least"', 'It takes 3 days.', 'It takes at least 3 days.'],
    ['"only"', 'In Development mode the app can request permissions from people with a role.', 'In Development mode the app can only request permissions from people with a role on the app.'],
    ['"under"', 'An hour to a first test connection.', 'Under an hour to a first test connection (not an official number).'],
    ['an "if" clause after a kept word', 'Minutes after you turn on Sharing.', 'Minutes after you turn on Sharing, if you answer No to the personal-data question: you send users the authorization URL.'],
    ['a negated tail', 'Google says these estimates are.', text],
  ])('rejects a cut that drops %s', (_, card, claimText) => expect(isCut(card, claimText)).toBe(false));
  it('lets a negation after a sentence end go with its sentence', () => {
    expect(isCut('Any workspace can install the integration as soon as it exists.', 'Any workspace can install the integration as soon as it exists. No listing or review is needed.')).toBe(true);
  });
  // Known limit: isCut checks word order and guarded words, not meaning. A reviewer reads every card sentence.
  it('does not catch a number moved to another noun (a person reads each card)', () => {
    expect(isCut('Google estimates 2-3 business days for restricted-scope verification.', text)).toBe(true);
  });
  it('finds a line-up that keeps the rule when the first match would break it', () => {
    expect(isCut('No user cap or test-user list.', 'No limited stage: no user cap or test-user list.')).toBe(true);
  });
});

describe('Guide: the card sentence of a stage time', () => {
  const withCard = (card: string, badge = 'hand_checked') => {
    const g = fixture();
    g.meta.badge = badge;
    g.body.tracks[0].stages.unlimited.time = { ...claim({ text: 'Review takes up to 10 business days, not guaranteed.' }), card };
    return g;
  };
  it('accepts a cut of the claim on a hand-checked guide', () => {
    expect(Guide.safeParse(withCard('Review takes up to 10 business days.')).error).toBeUndefined();
  });
  it('rejects a card that is not a cut, one on an agent draft, and one over 80 characters', () => {
    rejects(withCard('Review takes 10 days.'), /must be a cut of the claim text/);
    rejects(withCard('Review takes up to 10 business days.', 'agent_generated'), /only a hand-checked guide may hold a card sentence/);
    expect(Guide.safeParse(withCard('Review '.repeat(12) + 'takes.')).success).toBe(false);
  });
  it('is not part of the writer draft schema', () => {
    expect(JSON.stringify(z.toJSONSchema(GuideDraft))).not.toContain('card');
  });
});
