import { toSse, type RunEvent } from '../shared/events';

/**
 * A text/event-stream body: one SSE frame per run event.
 * It closes itself after the first done or error and drops anything sent later, so a client sees at most one error.
 * Writes are not awaited: a slow or gone client must not stall the run or the D1 writes.
 */
export function sseStream() {
  const stream = new TextEncoderStream();
  const writer = stream.writable.getWriter();
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    writer.close().catch(() => {});
  };
  return {
    readable: stream.readable,
    send(event: RunEvent) {
      if (closed) return;
      writer.write(toSse(event)).catch(() => {}); // the client went away; the run carries on
      if (event.type === 'done' || event.type === 'error') close();
    },
    close,
  };
}
