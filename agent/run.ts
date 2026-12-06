import type Anthropic from '@anthropic-ai/sdk';
import fixture from '../shared/fixtures/run-events.sample.jsonl?raw';
import { RunEvent } from '../shared/events';
import type { Guide } from '../shared/guide';

export type Sink = (event: RunEvent) => void | Promise<void>;

export type Deps = {
  anthropic: Anthropic;
  fetch: typeof fetch;
  now: () => number;
  log: (message: string, data?: unknown) => void;
};

/**
 * Researches an app, writes its guide and sends every step to sink.
 * Stub until T05: replays the hand-written slack fixture with short delays, whatever the query.
 */
export async function runGuide(query: string, sink: Sink, deps: Deps): Promise<Guide> {
  let guide: Guide | undefined;
  for (const line of fixture.split('\n').filter(Boolean)) {
    const event = RunEvent.parse(JSON.parse(line));
    if (event.type === 'guide') guide = event.guide;
    await sink(event);
    await new Promise((resolve) => setTimeout(resolve, 60));
  }
  if (!guide) throw new Error('the fixture has no guide event');
  deps.log('runGuide stub replayed the fixture', { query });
  return guide;
}
