// The names "Did you mean" may suggest, one list for the browser (web/home, web/live) and the Worker (worker/index.ts).
import batch from '../data/batch/list.json';
import { didYouMean } from './slug';

/** The hand-checked guides in data/guides (web/home/index.test.ts keeps this in step with the files). */
export const HAND_CHECKED = [
  { slug: 'github', app: 'GitHub' },
  { slug: 'gmail', app: 'Gmail (Google)' },
  { slug: 'hubspot', app: 'HubSpot' },
  { slug: 'instagram', app: 'Instagram and Facebook Login (Meta)' },
  { slug: 'jira', app: 'Atlassian (Jira and Confluence)' },
  { slug: 'linear', app: 'Linear' },
  { slug: 'linkedin', app: 'LinkedIn' },
  { slug: 'notion', app: 'Notion' },
  { slug: 'shopify', app: 'Shopify' },
  { slug: 'slack', app: 'Slack' },
  { slug: 'twitter', app: 'X (Twitter)' },
  { slug: 'xero', app: 'Xero' },
  { slug: 'zoom', app: 'Zoom' },
];
/** The library names "Did you mean" may suggest: the hand-checked guides and the batch list, both in the bundle. Never a
 * guide from a live run: a run kept as "Patreoen" must not make a correctly typed "Patreon" look like a typo. */
export const KNOWN = [...HAND_CHECKED, ...(batch as { slug: string; app: string }[]).map(({ slug, app }) => ({ slug, app }))];
const APPS = KNOWN.map((k) => k.app); // one array for every call, so nearest builds its key map once
/** "Did you mean …?" for the typed text, from KNOWN and the Composio toolkit snapshot. */
export const typo = (q: string) => didYouMean(q, APPS);
