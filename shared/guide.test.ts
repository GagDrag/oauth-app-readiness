import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as z from 'zod';
import { Guide, GuideDraft, verifiedShare } from './guide';

const seed = () => JSON.parse(readFileSync('data/guides/github.json', 'utf8'));
const rejects = (g: unknown, needle: RegExp) => {
  const r = Guide.safeParse(g);
  expect(r.success).toBe(false);
  expect(r.error!.issues.map((i) => i.message).join('\n')).toMatch(needle);
};

describe('Guide', () => {
  it('accepts the hand-checked GitHub seed', () => {
    expect(() => Guide.parse(seed())).not.toThrow();
  });

  it('rule 1: a docs claim needs an http(s) source with a quote', () => {
    const g = seed();
    g.body.gotchas[0].sources[0].quote = '  ';
    rejects(g, /docs/);
  });

  it('rule 2: a community claim needs an http(s) source', () => {
    const g = seed();
    g.body.listing[1].sources[0].url = '#fn-1';
    rejects(g, /community/);
  });

  it('rule 3: an agent-generated guide never holds tested', () => {
    const g = seed();
    g.meta.badge = 'agent_generated';
    g.meta.field_notes = [{ id: '1', date: '2026-12-06', did: 'Created the app', saw: 'It worked', minutes: 3 }];
    g.body.gotchas[0] = { ...g.body.gotchas[0], level: 'tested', sources: [{ url: '#fn-1', quote: '' }] };
    rejects(g, /tested/);
  });

  it('rule 3: tested needs a #fn- source that matches a field note', () => {
    const g = seed();
    g.meta.field_notes = [{ id: '1', date: '2026-12-06', did: 'Created the app', saw: 'It worked', minutes: 3 }];
    g.body.gotchas[0] = { ...g.body.gotchas[0], level: 'tested', sources: [{ url: '#fn-2', quote: '' }] };
    rejects(g, /field note/);
    g.body.gotchas[0].sources[0].url = '#fn-1';
    expect(Guide.safeParse(g).success).toBe(true);
  });

  it('rule 4: no sources means unverified and no_source', () => {
    const g = seed();
    g.body.gotchas[0].sources = [];
    rejects(g, /no source/);
  });

  it('rule 5: rejects a javascript: URL', () => {
    const g = seed();
    g.body.gotchas[0].sources[0].url = 'javascript:alert(1)';
    rejects(g, /http/);
  });

  it('rule 5: a not-found entry names at least one checked URL', () => {
    const g = seed();
    g.meta.not_found[0].checked = [];
    rejects(g, /not.found/i);
  });

  it('official_domains defaults to empty and holds host names only', () => {
    expect(Guide.parse(seed()).meta.official_domains).toEqual([]);
    const g = seed();
    g.meta.official_domains = ['docs.github.com', 'github.com'];
    expect(Guide.parse(g).meta.official_domains).toEqual(['docs.github.com', 'github.com']);
    g.meta.official_domains = ['https://github.com/x'];
    expect(Guide.safeParse(g).success).toBe(false);
  });

  it('rule 6: rejects unknown keys', () => {
    const g = seed();
    g.body.gotchas[0].confidence = 0.9;
    expect(Guide.safeParse(g).success).toBe(false);
    const h = seed();
    h.meta.extra = true;
    expect(Guide.safeParse(h).success).toBe(false);
  });
});

describe('verifiedShare', () => {
  it('counts confirmed claims out of claims with an http(s) source', () => {
    const g = Guide.parse(seed());
    const before = verifiedShare(g);
    expect(before.n).toBe(0);
    expect(before.m).toBeGreaterThan(10);
    g.body.gotchas[0].verify = 'confirmed';
    g.body.gotchas[1].verify = 'confirmed';
    g.body.summary.verify = 'confirmed'; // no source: never counted
    expect(verifiedShare(g)).toEqual({ n: 2, m: before.m });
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
