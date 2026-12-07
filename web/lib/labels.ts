// The words the UI shows for schema values (spec sections 4, 5 and GLOSSARY.md).
import { claimsOf, verifiedShare, type Claim, type Guide, type Level, type Status, type Verify } from '../../shared/guide';
import { isHttp, oneLine } from './text';

type Track = Guide['body']['tracks'][number];
type Step = Guide['body']['steps'][number];

export const LEVEL_LABEL: Record<Level, string> = { tested: 'Tested by us', docs: 'Docs say', community: 'Community reports', unverified: 'Unverified' };
export const VERIFY_LABEL: Record<Verify, string> = {
  pending: 'not checked', // GuideView shows "checking" instead while a run is live
  confirmed: 'confirmed',
  downgraded: 'downgraded',
  disputed: 'disputed',
  unreachable: 'could not re-check',
  no_source: '',
};
export const STATUS_LABEL: Record<Status, string> = {
  managed: 'Managed app, no known caveat',
  managed_caveat: 'Managed app, with a caveat',
  own_app_needed: 'Own OAuth app needed',
  no_app: 'No-app toolkit',
  not_in_composio: 'Not in Composio',
};
export const DIFFICULTY_LABEL: Record<Track['difficulty'], string> = {
  self_serve: 'Self-serve',
  review_for_public_use: 'Review for public use',
  heavy_review: 'Heavy review',
  partner_gated: 'Partner-gated',
};
export const COST_LABEL: Record<Track['cost_to_unlimited'], string> = {
  none: 'No fee to reach unlimited use',
  paid: 'You pay to reach unlimited use',
  unknown: 'Cost to reach unlimited use not found',
};
export const BAND_LABEL: Record<Track['stages']['own_account']['band'], string> = {
  minutes: 'Minutes',
  hours: 'Hours',
  days: 'Days',
  weeks: 'Weeks',
  months: 'Months',
  unknown: 'Unknown',
  not_applicable: 'No such stage',
};
type Band = Track['stages']['own_account']['band'];
// A time that says nothing: the bare word "unknown", the "Not found." the assemble step stores for a blank, "n/a", "tbd".
const SAYS_NOTHING = /^(?:unknown|not (?:known|found|stated|given|published)|n\/a|tbd|\?)?$/i;
/** True when a stage's time text says nothing beyond its band (also when it only repeats the band's own word). */
export const saysNothing = (text: string, band: Band) => {
  const t = oneLine(text).replace(/[.!]+$/, '').toLowerCase();
  return SAYS_NOTHING.test(t) || t === BAND_LABEL[band].toLowerCase();
};
/** What every view (card, stage list, Markdown) prints after a stage's band, so a band is never followed by "unknown" again. */
export const NO_TIME = 'No source says how long this takes.';
export const NO_CLOSER_TIME = 'No source gives a closer time.';
/** A stage's time text as printed after its band: the text, or when it says nothing beyond the band, what is missing in plain
 * words; '' for a stage that does not exist (the band "No such stage" says it all). */
export const stageTime = (band: Band, text: string) => {
  if (saysNothing(text, band)) return band === 'unknown' ? NO_TIME : band === 'not_applicable' ? '' : NO_CLOSER_TIME;
  // A text that opens with the bare word ("unknown. A forum poster says ...") keeps only the rest.
  return oneLine(text).replace(/^unknown\s*[:.;,-]\s+(\S)/i, (_, c: string) => c.toUpperCase());
};
/** A step's time as printed: '' when it says nothing, so no step reads "You must do unknown". */
export const stepTime = (time: string) => (SAYS_NOTHING.test(oneLine(time).replace(/[.!]+$/, '')) ? '' : oneLine(time));
export const STAGE_LABEL: Record<Step['stage'], string> = {
  own_account: 'Your own account',
  limited: 'Limited outside use',
  unlimited: 'Unlimited use',
  listing: 'Listing',
};
export const ACTOR_LABEL: Record<Step['actor'], string> = { agent: 'Agent can do', you: 'You must do', wait: 'Wait' };
export const NEED_LABEL: Record<Guide['body']['requirements'][number]['need'], string> = { required: 'required', not_required: 'not required', depends: 'depends' };
/** Section names the research call uses for claims and not-found entries (spec section 6). */
export const SECTION_LABEL: Record<string, string> = {
  ...STAGE_LABEL,
  summary: 'Summary',
  composio: 'Composio',
  cost: 'Cost',
  steps: 'Steps',
  requirements: 'Requirements',
  customer_approval: 'Customer-side approval',
  traction_gate: 'Traction gate',
  gotchas: 'Gotchas',
  upcoming: 'Upcoming changes',
  blockers: 'Blockers',
  agent_can: 'What an agent can do',
};
/** Eval fields of data/report.json (shared/report.ts). */
export const FIELD_LABEL: Record<string, string> = {
  difficulty: 'Difficulty',
  band_own_account: 'Band: your own account',
  band_limited: 'Band: limited outside use',
  band_unlimited: 'Band: unlimited use',
  cost_to_unlimited: 'Cost to unlimited use',
  traction_gate: 'Traction gate',
  customer_approval: 'Customer-side approval',
  fact_1: 'Key fact 1',
  fact_2: 'Key fact 2',
  fact_3: 'Key fact 3',
  fact_4: 'Key fact 4',
  fact_5: 'Key fact 5',
};
export const labelOf = (labels: Record<string, string>, key: string) => labels[key] ?? key.replaceAll('_', ' ');
export const BADGE_LABEL: Record<Guide['meta']['badge'], string> = { hand_checked: 'Hand-checked', agent_generated: 'Agent draft, not hand-checked' };
export const STAGES = ['own_account', 'limited', 'unlimited'] as const;
/** Shown instead of a level on a guide summary with no source of its own: it sums up the claims below, which carry the levels. */
export const SUMMARY_LABEL = 'Summary of the claims below';
/** A summary that cites nothing is a synthesis of the guide's claims (spec section 4 would give it Unverified as uncited). */
export const isSynthesis = (c: Claim) => c.sources.length === 0;
export const RECONNECT = 'Moving to your own OAuth app makes every connected user reconnect.';
/** Only a managed app has connected users to move off it. */
export const hasReconnect = (status: Status) => status === 'managed' || status === 'managed_caveat';
/** Takes the place of the Today / Move when / Own OAuth app lines, which all read "Not found" for such an app. */
export const NOT_IN_COMPOSIO = "This app is not in Composio's toolkit list, so there is no managed app: you need your own OAuth app and your own code to connect it.";
/** Plain words for the codes a failed page read carries in the timeline. */
export const READ_FAILED_LABEL: Record<string, string> = {
  url_not_in_prior_context: 'not fetched',
  url_not_allowed: 'not fetched',
  url_not_accessible: 'the page did not load',
};

/** The verified share in words: "N of M claims confirmed", and how many the verifier could not re-check when there are
 * any, so pages it could not read (docs that render with JavaScript) do not read as a bad guide. */
export function shareText(guide: Guide): string {
  const { n, m } = verifiedShare(guide);
  // The same claims verifiedShare counts: those with an http(s) source.
  const k = claimsOf(guide).filter(({ claim }) => claim.verify === 'unreachable' && claim.sources.some((s) => isHttp(s.url))).length;
  return `${n} of ${m} claims confirmed${k ? `, ${k} could not be re-checked` : ''}`;
}
