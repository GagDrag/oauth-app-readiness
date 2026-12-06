// Run events (spec section 6). Over HTTP each event is one SSE frame: "event: <type>\ndata: <json>\n\n".
import * as z from 'zod';
import { Guide, Level, Status, Verify } from './guide';

/** One row of the research claim table. */
export const ClaimRow = z.strictObject({
  id: z.string(),
  section: z.string(),
  text: z.string(),
  citations: z.array(z.strictObject({ url: z.string(), cited_text: z.string() })),
});

export const RunEvent = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('started'), query: z.string(), slug: z.string(), app: z.string() }),
  z.strictObject({ type: z.literal('composio'), status: Status, toolkit: z.string() }),
  z.strictObject({ type: z.literal('search'), query: z.string() }),
  z.strictObject({ type: z.literal('read'), url: z.string() }),
  z.strictObject({ type: z.literal('read_failed'), url: z.string(), code: z.string() }),
  z.strictObject({ type: z.literal('progress'), text: z.string() }),
  // The research is starting again: the live view clears the claims it has shown so far.
  z.strictObject({ type: z.literal('restart'), reason: z.string() }),
  ClaimRow.extend({ type: z.literal('claim') }),
  z.strictObject({ type: z.literal('not_found'), section: z.string(), what: z.string(), checked: z.array(z.string()) }),
  z.strictObject({ type: z.literal('guide'), guide: Guide }),
  z.strictObject({ type: z.literal('verify'), path: z.string(), level: Level, verify: Verify }),
  z.strictObject({
    type: z.literal('done'),
    slug: z.string(),
    cost_usd: z.number(),
    seconds: z.number(),
    verified: z.strictObject({ n: z.number().int(), m: z.number().int() }),
  }),
  z.strictObject({ type: z.literal('error'), message: z.string(), retryable: z.boolean() }),
]);

export type ClaimRow = z.infer<typeof ClaimRow>;
export type RunEvent = z.infer<typeof RunEvent>;

export const toSse = (event: RunEvent) => `event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`;

/** Parses whole SSE frames. The caller buffers the stream and passes text up to the last "\n\n". */
export function parseSse(chunk: string): RunEvent[] {
  return chunk
    .split('\n\n')
    .filter((frame) => frame.trim())
    .map((frame) => {
      const data = frame
        .split('\n')
        .filter((line) => line.startsWith('data:'))
        .map((line) => line.slice(5).trimStart())
        .join('\n');
      return RunEvent.parse(JSON.parse(data));
    });
}
