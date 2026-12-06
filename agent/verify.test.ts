import { describe, expect, it } from 'vitest';
import type Anthropic from '@anthropic-ai/sdk';
import github from '../data/guides/github.json';
import type { RunEvent } from '../shared/events';
import { Guide, claimsOf, type Claim, type Level } from '../shared/guide';
import type { Deps } from './run';
import { applyVerdict, findQuote, verifyGuide, type Outcome } from './verify';

const claim = (level: Level, url = 'https://example.com/a'): Claim => ({
  text: 'A claim.',
  level,
  sources: [{ url, quote: 'q' }],
  checked_on: '2026-12-06',
  verify: 'pending',
});
const RANK: Record<Level, number> = { unverified: 0, community: 1, docs: 2, tested: 3 };
const isHttp = (url: string) => /^https?:/.test(url);

describe('applyVerdict (the downgrade rule)', () => {
  it('supports: confirmed, level unchanged', () => {
    expect(applyVerdict(claim('docs'), 'supports')).toMatchObject({ level: 'docs', verify: 'confirmed' });
  });
  it('partial and unrelated: unverified and downgraded', () => {
    expect(applyVerdict(claim('docs'), 'partial')).toMatchObject({ level: 'unverified', verify: 'downgraded' });
    expect(applyVerdict(claim('community'), 'unrelated')).toMatchObject({ level: 'unverified', verify: 'downgraded' });
  });
  it('contradicts: unverified and disputed', () => {
    expect(applyVerdict(claim('docs'), 'contradicts')).toMatchObject({ level: 'unverified', verify: 'disputed' });
  });
  it('unreachable: level unchanged', () => {
    expect(applyVerdict(claim('community'), 'unreachable')).toMatchObject({ level: 'community', verify: 'unreachable' });
  });
  it('never raises a level, for every level and every outcome', () => {
    const outcomes: Outcome[] = ['supports', 'partial', 'contradicts', 'unrelated', 'unreachable'];
    for (const level of ['tested', 'docs', 'community', 'unverified'] as const) {
      for (const outcome of outcomes) expect(RANK[applyVerdict(claim(level), outcome).level]).toBeLessThanOrEqual(RANK[level]);
    }
  });
  it('skips tested claims', () => {
    const tested = claim('tested', '#fn-1');
    expect(applyVerdict(tested, 'contradicts')).toEqual(tested);
  });
  it('leaves claims without an http(s) source as no_source', () => {
    const none: Claim = { text: 'x', level: 'unverified', sources: [], checked_on: '2026-12-06', verify: 'no_source' };
    expect(applyVerdict(none, 'contradicts')).toEqual(none);
  });
});

describe('findQuote', () => {
  const page = 'Apps must be reviewed before they can be installed by users outside your own organisation. Review takes about ten business days.';
  it('finds an exact quote', () => {
    expect(findQuote(page, 'Review takes about ten business days.').found).toBe(true);
  });
  it('ignores whitespace and case differences', () => {
    expect(findQuote(page, 'review  TAKES about\n ten business   days').found).toBe(true);
  });
  it('passes a 90% fuzzy match and fails an 80% one', () => {
    // 10 words: one changed is 90%, two changed is 80%.
    expect(findQuote(page, 'must be checked before they can be installed by users').found).toBe(true);
    expect(findQuote(page, 'must be checked before they could be installed by users').found).toBe(false);
  });
  it('fails a quote that is not there', () => {
    expect(findQuote(page, 'Pricing starts at ten dollars per seat per month').found).toBe(false);
  });
});

describe('verifyGuide', () => {
  const fakeAnthropic = (verdict: string) =>
    ({
      messages: {
        parse: async (params: { messages: { content: string }[] }) => {
          const ids = [...params.messages[0].content.matchAll(/"id":"(c\d+)"/g)].map((m) => m[1]);
          return {
            stop_reason: 'end_turn',
            usage: { input_tokens: 10_000, output_tokens: 1_000 },
            parsed_output: { verdicts: ids.map((id) => ({ id, verdict, reason: 'r' })) },
          };
        },
      },
    }) as unknown as Anthropic;
  const deps = (anthropic: Anthropic, fetch: typeof globalThis.fetch): Deps => ({ anthropic, fetch, now: () => 0, log: () => {} });
  const guide = Guide.parse(github);
  const checked = claimsOf(guide).filter(({ claim }) => claim.level !== 'tested' && claim.sources.some((s) => isHttp(s.url)));

  it('emits one verify event per claim, fetches each URL at most once and never more than 10', async () => {
    const fetched: string[] = [];
    const fetch = (async (url: string) => {
      fetched.push(url);
      return new Response('<p>' + 'page text '.repeat(50) + '</p>', { headers: { 'content-type': 'text/html' } });
    }) as typeof globalThis.fetch;
    const events: RunEvent[] = [];
    const { guide: out, cost_usd } = await verifyGuide(guide, {}, (e) => void events.push(e), deps(fakeAnthropic('supports'), fetch));

    expect(fetched.length).toBeGreaterThan(0);
    expect(fetched.length).toBeLessThanOrEqual(10);
    expect(new Set(fetched).size).toBe(fetched.length);
    expect(events.filter((e) => e.type === 'verify').map((e) => e.type === 'verify' && e.path)).toEqual(claimsOf(guide).map((f) => f.path));
    expect(Guide.safeParse(out).success).toBe(true);
    for (const { path, claim } of claimsOf(out)) {
      const before = claimsOf(guide).find((f) => f.path === path)!.claim;
      expect(RANK[claim.level]).toBeLessThanOrEqual(RANK[before.level]);
    }
    expect(cost_usd).toBeCloseTo(0.0015, 6); // 10k in at 0.10 plus 1k out at 0.50 per million
  });

  it('uses research pages before fetching', async () => {
    const urls = new Set(checked.flatMap(({ claim }) => claim.sources.map((s) => s.url)));
    const pages = Object.fromEntries([...urls].map((u) => [u, 'research text']));
    const fetch = (async () => {
      throw new Error('should not fetch');
    }) as typeof globalThis.fetch;
    const { guide: out } = await verifyGuide(guide, pages, () => {}, deps(fakeAnthropic('contradicts'), fetch));
    expect(claimsOf(out).filter(({ claim }) => claim.verify === 'disputed')).toHaveLength(checked.length);
  });

  it('marks claims on an unreachable page unreachable and keeps their level', async () => {
    const down = (async () => new Response('nope', { status: 503 })) as typeof globalThis.fetch;
    const { guide: out, cost_usd } = await verifyGuide(guide, {}, () => {}, deps(fakeAnthropic('contradicts'), down));
    for (const { path } of checked) {
      const after = claimsOf(out).find((f) => f.path === path)!.claim;
      const before = claimsOf(guide).find((f) => f.path === path)!.claim;
      expect(after).toMatchObject({ verify: 'unreachable', level: before.level });
    }
    expect(cost_usd).toBe(0); // nothing to judge, so no model call
  });
});
