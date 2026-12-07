// Copy as Markdown: the whole guide as plain Markdown, every claim with its evidence level and source URLs.
// Every guide string is put on one line first, so guide text cannot open a heading or a list of its own.
import type { Claim, Guide } from '../../shared/guide';
import { ACTOR_LABEL, BADGE_LABEL, BAND_LABEL, COST_LABEL, DIFFICULTY_LABEL, hasReconnect, LEVEL_LABEL, NEED_LABEL, NOT_IN_COMPOSIO, isSynthesis, RECONNECT, shareText, SUMMARY_LABEL, saysNothing, STAGE_LABEL, STAGES, stageTime, STATUS_LABEL, stepTime, VERIFY_LABEL } from './labels';
import { shownComposio, shownSteps } from '../../shared/composio';
import { oneLine } from './text';

const claim = (c: Claim) => {
  const verify = VERIFY_LABEL[c.verify];
  const sources = c.sources.length ? ` Sources: ${c.sources.map((s) => s.url).join(', ')}` : '';
  return oneLine(`${c.text} (${LEVEL_LABEL[c.level]}${verify ? `, ${verify}` : ''})${sources}`);
};
const list = (title: string, items: string[]) => (items.length ? [`## ${title}`, '', ...items.map((i) => `- ${oneLine(i)}`), ''] : []);

export function toMarkdown(guide: Guide): string {
  const { meta, body } = guide;
  const stageOrder = ['own_account', 'limited', 'unlimited', 'listing'] as const;
  return [
    `# ${oneLine(meta.app)}`,
    '',
    `${BADGE_LABEL[meta.badge]} · ${shareText(guide)} · checked ${meta.checked_on}`,
    '',
    isSynthesis(body.summary) ? oneLine(`${body.summary.text} (${SUMMARY_LABEL})`) : claim(body.summary),
    '',
    ...body.tracks.flatMap((t) => [
      `## ${oneLine(t.name)}`,
      '',
      `Difficulty: ${DIFFICULTY_LABEL[t.difficulty]}. ${COST_LABEL[t.cost_to_unlimited]}.`,
      t.scopes.length ? oneLine(`Scopes: ${t.scopes.join(', ')}`) : '',
      '',
      ...STAGES.flatMap((k) => {
        const { band, time } = t.stages[k];
        const text = stageTime(band, time.text);
        // A sentence we wrote for a time that says nothing carries no level: it rates nothing.
        const shown = !text ? '.' : saysNothing(time.text, band) ? `: ${text}` : `: ${claim({ ...time, text })}`;
        return [`- ${STAGE_LABEL[k]} (${BAND_LABEL[band]})${shown}`, ...t.stages[k].conditions.map((c) => `  - ${claim(c)}`)];
      }),
      ...t.traction_gate.map((c) => `- Traction gate: ${claim(c)}`),
      '',
    ]),
    '## Composio',
    '',
    `Status: ${STATUS_LABEL[meta.composio_status]}`,
    '',
    ...(meta.composio_status === 'not_in_composio'
      ? [NOT_IN_COMPOSIO]
      : [
          ...([
            ['Today', shownComposio(guide).today],
            ['Move when', shownComposio(guide).move_when],
            ['Own OAuth app or managed app', shownComposio(guide).own_vs_managed],
          ] as const).flatMap(([label, c]) => (c.text ? [`- ${label}: ${claim(c)}`] : [])),
        ]),
    '',
    ...(hasReconnect(meta.composio_status) ? [RECONNECT, ''] : []),
    ...list('Cost', body.cost.map(claim)),
    ...stageOrder.flatMap((k) =>
      list(`Steps: ${STAGE_LABEL[k]}`, shownSteps(guide).filter((s) => s.stage === k).map((s) => `${[ACTOR_LABEL[s.actor], stepTime(s.time)].filter(Boolean).join(', ')}: ${claim(s.claim)}`)),
    ),
    ...list('Requirements', body.requirements.map((r) => `${r.item} (${NEED_LABEL[r.need]}): ${claim(r.claim)}`)),
    ...list('Customer-side approval', body.customer_approval.map(claim)),
    ...list('Gotchas', body.gotchas.map(claim)),
    ...list('Upcoming changes', body.upcoming.map((u) => `${u.date}: ${claim(u.claim)}`)),
    ...list('Blockers', body.blockers.map(claim)),
    ...list('What an agent can do', body.agent_can.map(claim)),
    ...list('Listing', body.listing.map(claim)),
    ...list('Not found', meta.not_found.map((n) => `${n.what} Checked: ${n.checked.join(', ')}`)),
    ...list('Field notes', meta.field_notes.map((n) => `${n.date}, ${n.minutes} min: ${n.did} Saw: ${n.saw}`)),
  ].join('\n');
}
