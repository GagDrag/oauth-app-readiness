// Debug option for scripts: every streamed request of the client appends its raw stream events to a JSONL file,
// after one {"request": n, ...} line, so an uncited research run can be read afterwards. Write it outside the repo;
// .gitignore holds raw-*.jsonl in case one lands inside.
import type Anthropic from '@anthropic-ai/sdk';
import { appendFileSync, writeFileSync } from 'node:fs';

export function recordRaw(client: Anthropic, path: string): Anthropic {
  writeFileSync(path, '');
  const messages = client.beta.messages;
  const stream = messages.stream.bind(messages);
  let n = 0;
  messages.stream = ((params, options) => {
    const { model, messages: sent, container } = params as { model: string; messages: unknown[]; container?: string };
    appendFileSync(path, JSON.stringify({ request: ++n, model, messages: sent.length, container }) + '\n');
    const s = stream(params, options);
    s.on('streamEvent', (e) => appendFileSync(path, JSON.stringify(e) + '\n'));
    return s;
  }) as typeof messages.stream;
  return client;
}
