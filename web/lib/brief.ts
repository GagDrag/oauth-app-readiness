// The agent brief (ADR 0006): the guide's steps as a prompt, with a hard stop at every human or waiting step.
import type { Guide } from '../../shared/guide';
import { STAGE_LABEL } from './labels';

// "Pick the owner" -> "pick the owner"; leaves acronyms such as "OAuth" alone.
const lower = (s: string) => (/^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);

export function toAgentBrief(guide: Guide): string {
  const { meta, body } = guide;
  const steps = body.steps.map((s, i) => {
    const text = s.claim.text;
    const line = s.actor === 'agent' ? text : s.actor === 'you' ? `STOP: ask the human to ${lower(text)}` : `STOP: wait for this: ${text}`;
    return `${i + 1}. ${line} (${STAGE_LABEL[s.stage]}, ${s.time})`;
  });
  return [
    `You are helping a developer set up their own OAuth app at ${meta.app} and connect it to Composio.`,
    `This brief comes from the guide at /g/${meta.slug} (checked ${meta.checked_on}). Track: ${body.tracks[0].name}.`,
    '',
    'Rules:',
    '- Do the steps in order. Do only the steps without STOP yourself.',
    '- At every STOP, stop and tell the human what is needed. Go on only after they say it is done.',
    '- Redirect URI: copy the callback URL exactly as the Composio auth config shows it. Do not take one from docs or memory; Composio pages show more than one.',
    '- Never write, log or store a client secret. The human pastes secrets into Composio.',
    '- Do not submit anything for provider review.',
    '',
    'Steps:',
    ...steps,
  ].join('\n');
}
