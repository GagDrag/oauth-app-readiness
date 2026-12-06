// The live view's state, built by folding run events (spec section 6) in arrival order.
import type { RunEvent } from '../../shared/events';
import type { Guide, Status } from '../../shared/guide';

type Of<T extends RunEvent['type']> = Extract<RunEvent, { type: T }>;
export type TimelineEvent = Of<'search' | 'read' | 'read_failed' | 'progress' | 'claim' | 'not_found'>;

export type LiveState = {
  app?: string;
  slug?: string;
  composio?: { status: Status; toolkit: string };
  timeline: TimelineEvent[];
  guide?: Guide;
  done?: Omit<Of<'done'>, 'type'>;
  error?: { message: string; retryable: boolean };
};

export const initialState: LiveState = { timeline: [] };

export function applyEvent(state: LiveState, event: RunEvent): LiveState {
  switch (event.type) {
    case 'started':
      return { ...state, app: event.app, slug: event.slug };
    case 'composio':
      return { ...state, composio: { status: event.status, toolkit: event.toolkit } };
    case 'guide':
      return { ...state, guide: event.guide };
    case 'verify':
      return state.guide ? { ...state, guide: setClaim(state.guide, event.path, { level: event.level, verify: event.verify }) } : state;
    case 'done': {
      const { type: _, ...done } = event;
      return { ...state, done };
    }
    case 'error':
      return { ...state, error: { message: event.message, retryable: event.retryable } };
    case 'restart':
      // The run starts over: what the first attempt found no longer counts.
      return {
        ...state,
        guide: undefined,
        timeline: [...state.timeline.filter((e) => e.type !== 'claim' && e.type !== 'not_found'), { type: 'progress', text: event.reason }],
      };
    case 'search':
    case 'read':
    case 'read_failed':
    case 'progress':
    case 'claim':
    case 'not_found':
      return { ...state, timeline: [...state.timeline, event] };
    default: {
      const unknown: never = event; // a new event type must be handled above
      return unknown;
    }
  }
}

/** A copy of the guide with the claim at a JSON pointer (e.g. /body/gotchas/2) patched. An unknown path leaves it unchanged. */
function setClaim(guide: Guide, path: string, patch: object): Guide {
  const keys = path.split('/').slice(1).map((k) => k.replaceAll('~1', '/').replaceAll('~0', '~'));
  const copy = structuredClone(guide);
  let node: unknown = copy;
  for (const k of keys.slice(0, -1)) node = node && typeof node === 'object' ? (node as Record<string, unknown>)[k] : undefined;
  const last = keys.at(-1);
  const parent = node as Record<string, unknown> | undefined;
  const claim = last !== undefined && parent && typeof parent === 'object' ? parent[last] : undefined;
  if (!claim || typeof claim !== 'object' || !('verify' in claim)) return guide;
  parent![last!] = { ...claim, ...patch };
  return copy;
}
