// The words the UI shows for schema values (spec sections 4, 5 and GLOSSARY.md).
import type { Guide, Level, Status, Verify } from '../../shared/guide';

type Track = Guide['body']['tracks'][number];
type Step = Guide['body']['steps'][number];

export const LEVEL_LABEL: Record<Level, string> = { tested: 'Tested by us', docs: 'Docs say', community: 'Community reports', unverified: 'Unverified' };
export const VERIFY_LABEL: Record<Verify, string> = {
  pending: 'checking',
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
export const STAGE_LABEL: Record<Step['stage'], string> = {
  own_account: 'Your own account',
  limited: 'Limited outside use',
  unlimited: 'Unlimited use',
  listing: 'Listing',
};
export const ACTOR_LABEL: Record<Step['actor'], string> = { agent: 'Agent can do', you: 'You must do', wait: 'Wait' };
export const BADGE_LABEL: Record<Guide['meta']['badge'], string> = { hand_checked: 'Hand-checked', agent_generated: 'Agent-generated' };
export const STAGES = ['own_account', 'limited', 'unlimited'] as const;
export const RECONNECT = 'Moving to your own OAuth app makes every connected user reconnect.';
