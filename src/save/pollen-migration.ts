/**
 * Version 60 of the save (spec 09, Pollen; #485): pollen, the Dance floor and
 * its scouts, in each hive and in what a session and a report keep of it.
 * What doesn't fit is passed on for the shape check to reject.
 */
import { D } from '../engine/num';
import { encode } from './codec';
import { isPlain, type Plain } from './shape';

const NONE = encode(D(0));

/** `x` with `under` beneath what it holds; anything but an object is passed on. */
const over = (under: Plain, x: unknown): unknown => (isPlain(x) ? { ...under, ...x } : x);

/** A hive, or the start a report kept of it, with pollen and scouts in its counts. */
const counted = (kept: unknown): unknown =>
  isPlain(kept) && isPlain(kept.tally) ? { ...kept, tally: { ...kept.tally, pollen: NONE, trained: over({ scouts: 0 }, kept.tally.trained) } } : kept;

/** A session or a report, with the start it kept and its first half's counted so. */
function started(holder: unknown): unknown {
  if (!isPlain(holder)) return holder;
  const { from, half } = holder;
  return {
    ...holder,
    ...(from === undefined ? {} : { from: counted(from) }),
    ...(isPlain(half) ? { half: { ...half, from: counted(half.from), to: counted(half.to) } } : {}),
  };
}

/** One hive, the one that plays or the one at rest: no pollen, no Dance floor, and all the scouts it comes to have work for wanted. */
function hived(x: Plain): Plain {
  const { orders, buildings, hive } = x;
  return {
    ...x,
    pollen: NONE,
    orders: isPlain(orders) ? { ...orders, wants: over({ scouts: 'all' }, orders.wants) } : orders,
    buildings: over({ 'dance floor': { level: 0 } }, buildings),
    hive: isPlain(hive) ? { ...(counted(hive) as Plain), trained: over({ scouts: 0 }, hive.trained), training: over({ scouts: 0 }, hive.training) } : hive,
  };
}

export function withPollen(state: unknown): unknown {
  if (!isPlain(state)) return state;
  const { second } = state;
  return {
    ...hived(state),
    second: isPlain(second) && isPlain(second.hive) ? { ...second, hive: hived(second.hive) } : second,
    session: started(state.session),
    report: started(state.report),
  };
}
