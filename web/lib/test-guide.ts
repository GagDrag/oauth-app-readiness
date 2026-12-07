// A small guide with fixed texts for the copy-format tests. The hand-checked guides in data/guides change
// after each setup attempt, so tests that need exact steps, times or stage texts use this instead.
import github from '../../data/guides/github.json';
import { Guide, type Claim } from '../../shared/guide';

export const claim = (text: string): Claim => ({ text, level: 'docs', sources: [{ url: 'https://example.com/docs', quote: 'A quote.' }], checked_on: '2026-12-06', verify: 'pending' });

const source = Guide.parse(github);
const track = {
  ...source.body.tracks[0],
  name: 'Test track',
  difficulty: 'self_serve' as const,
  cost_to_unlimited: 'none' as const,
  stages: {
    own_account: { band: 'minutes' as const, time: claim('About 5 minutes.'), conditions: [] },
    limited: { band: 'not_applicable' as const, time: claim('No limited stage.'), conditions: [] },
    unlimited: { band: 'days' as const, time: claim('A few days of review.'), conditions: [] },
  },
};

export const testGuide = Guide.parse({
  ...source,
  meta: { ...source.meta, app: 'Testapp', slug: 'testapp' },
  body: {
    ...source.body,
    tracks: [track],
    steps: [
      { actor: 'agent', stage: 'own_account', time: '2 min', claim: claim('Read the default redirect URI from the toolkit page.') },
      { actor: 'you', stage: 'own_account', time: '5 min', claim: claim('Register the app at the provider.') },
      { actor: 'wait', stage: 'unlimited', time: '3 days', claim: claim('The provider reviews the app.') },
    ],
  },
});

/** The test guide with other tracks or steps. */
export const withBody = (body: Partial<Guide['body']>) => Guide.parse({ ...testGuide, body: { ...testGuide.body, ...body } });
