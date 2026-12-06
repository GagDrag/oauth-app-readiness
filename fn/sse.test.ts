import { describe, expect, it } from 'vitest';
import { parseSse } from '../shared/events';
import { sseStream } from './sse';

describe('sseStream', () => {
  it('frames one event per SSE frame and closes after done', async () => {
    const sse = sseStream();
    sse.send({ type: 'started', query: 'slack', slug: 'slack', app: 'Slack' });
    sse.send({ type: 'progress', text: 'Reading the docs' });
    sse.send({ type: 'done', slug: 'slack', cost_usd: 0.2, seconds: 50, verified: { n: 1, m: 2 } });
    sse.send({ type: 'progress', text: 'after done' }); // dropped
    const text = await new Response(sse.readable).text(); // resolves only once the stream is closed
    expect(text.split('\n\n').filter(Boolean)).toHaveLength(3);
    expect(text.startsWith('event: started\ndata: {')).toBe(true);
    expect(parseSse(text).map((e) => e.type)).toEqual(['started', 'progress', 'done']);
  });

  it('closes after the first error and drops a second one', async () => {
    const sse = sseStream();
    sse.send({ type: 'error', message: 'The run failed.', retryable: true });
    sse.send({ type: 'error', message: 'Again.', retryable: true });
    const text = await new Response(sse.readable).text();
    expect(parseSse(text)).toEqual([{ type: 'error', message: 'The run failed.', retryable: true }]);
  });

  it('close() ends a stream that never sent done or error', async () => {
    const sse = sseStream();
    sse.send({ type: 'progress', text: 'x' });
    sse.close();
    expect(parseSse(await new Response(sse.readable).text())).toHaveLength(1);
  });
});
