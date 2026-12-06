import type { RunEvent } from '../shared/events';
import type { Guide } from '../shared/guide';
import { RESERVE_USD } from './limits';

/**
 * The sink the Worker gives runGuide. It saves the guide when it first appears, keeps the verify states on that copy,
 * and saves it again before done goes out: the live view loads the saved guide as soon as it sees done.
 */
export function runSink(io: { save: (guide: Guide) => Promise<void>; send: (event: RunEvent) => void }) {
  let guide: Guide | undefined;
  let cost = RESERVE_USD; // kept if the run fails before done: it may already have spent up to that
  const sink = async (event: RunEvent) => {
    if (event.type === 'guide') {
      guide = structuredClone(event.guide);
      await io.save(guide);
    }
    if (event.type === 'verify' && guide) {
      const claim = event.path.split('/').slice(1).reduce<any>((node, key) => node?.[key], guide);      if (claim) Object.assign(claim, { level: event.level, verify: event.verify });
    }
    if (event.type === 'done') {
      cost = event.cost_usd;
      if (guide) await io.save(guide);
    }
    io.send(event);
  };
  return { sink, cost: () => cost };
}
