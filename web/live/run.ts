// Starts a run with POST /api/generate and reads its event stream (spec sections 6 and 7).
import { parseSse, type RunEvent } from '../../shared/events';

export type RunOutcome =
  | { kind: 'cached'; slug: string } // the guide is already in the library
  | { kind: 'busy'; slug: string | null } // 409: someone else is generating it
  | { kind: 'refused'; status: number }
  | { kind: 'did_you_mean'; name: string } // 400: a near miss of a known name, sent without keep
  | { kind: 'offline' }
  | { kind: 'finished' } // the stream sent done or error
  | { kind: 'stopped' }; // the stream ended or broke before done or error

/** keep: the user chose to keep the name as typed after "Did you mean"; the Worker refuses a near miss without it. */
export async function startRun(fetchImpl: typeof fetch, query: string, turnstile: string, onEvent: (e: RunEvent) => void, keep = false): Promise<RunOutcome> {
  let res: Response;
  try {
    res = await fetchImpl('/api/generate', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query, turnstile, keep }) });
  } catch {
    return { kind: 'offline' };
  }
  if (res.status === 409) {
    const body = (await res.json().catch(() => null)) as { slug?: unknown } | null;
    return { kind: 'busy', slug: typeof body?.slug === 'string' && body.slug ? body.slug : null };
  }
  if (res.status === 400) {
    const body = (await res.json().catch(() => null)) as { error?: unknown; name?: unknown } | null;
    if (body?.error === 'did_you_mean' && typeof body.name === 'string' && body.name) return { kind: 'did_you_mean', name: body.name };
  }
  const stream = (res.headers.get('content-type') ?? '').includes('text/event-stream');
  if (res.ok && !stream) {
    const body = (await res.json().catch(() => null)) as { slug?: unknown } | null;
    return typeof body?.slug === 'string' ? { kind: 'cached', slug: body.slug } : { kind: 'refused', status: res.status };
  }
  if (!res.ok || !res.body) return { kind: 'refused', status: res.status };

  let ended = false;
  const emit = (text: string) =>
    parseSse(text).forEach((e) => {
      if (e.type === 'done' || e.type === 'error') ended = true;
      onEvent(e);
    });
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = '';
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += value;
      const cut = buffer.lastIndexOf('\n\n');
      if (cut < 0) continue;
      emit(buffer.slice(0, cut + 2));
      buffer = buffer.slice(cut + 2);
    }
    if (buffer.trim()) emit(buffer); // a last frame without its blank line
  } catch {
    // a dropped connection or a frame that does not parse
  }
  return ended ? { kind: 'finished' } : { kind: 'stopped' };
}
