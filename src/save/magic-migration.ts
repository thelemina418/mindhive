/**
 * Version 40 of the save (spec 09, The two arms; #482): the Shrine and the
 * melissae, and Gamaliel's own holds and surges. Apart from `migrations.ts`
 * for its length. What doesn't fit is passed on for the shape check to
 * reject.
 */
import { reheld, sending, type Holds } from './reheld';
import { isPlain, type Plain } from './shape';

/** What a cell of Gamaliel's held in full at version 39, as the ladder derived it: `base × growth^depth`, her heart as the rest. A Malphas's factor is the same now and leaves her cells' shares be. */
const WAS: Holds = { base: 17000 * 0.05572, growth: 1.125, heart: 1 };

/** What version 40 gave her cells (#482), until version 42 set them again. */
export const MAGIC_HOLDS: Holds = { base: 1000, growth: 1.06, heart: 1.5 };

/** `x` with `under` beneath what it holds; anything but an object is passed on. */
const over = (under: Plain, x: unknown): unknown => (isPlain(x) ? { ...under, ...x } : x);

/** The hive, or the start a report kept of it, with the Shrine among its kinds and the melissae among its castes. */
const counted = (kept: unknown): unknown =>
  isPlain(kept)
    ? { ...kept, buildingsLost: over({ shrine: 0 }, kept.buildingsLost), ...(isPlain(kept.tally) ? { tally: { ...kept.tally, trained: over({ melissae: 0 }, kept.tally.trained) } } : {}) }
    : kept;

/** A session or a report with the start it kept, and its first half's, counted anew. */
function started(holder: unknown): unknown {
  if (!isPlain(holder)) return holder;
  const { from, half } = holder;
  return {
    ...holder,
    ...(from === undefined ? {} : { from: counted(from) }),
    ...(isPlain(half) ? { half: { ...half, from: counted(half.from), to: counted(half.to) } } : {}),
  };
}

/**
 * A version 39 state at version 40. The hive plays on where it stood: its
 * ground, bees, honey and wax are untouched, and it has no Shrine yet, with
 * all the melissae it has work for wanted. On Gamaliel each cell of hers
 * keeps the share of its hold it had.
 */
export function withMagic(state: unknown): unknown {
  if (!isPlain(state)) return state;
  const { orders, hive, buildings } = state;
  return {
    ...state,
    map: reheld(state, 'gamaliel', WAS, MAGIC_HOLDS),
    husks: sending(state, 'gamaliel'),
    orders: isPlain(orders) ? { ...orders, wants: over({ melissae: 'all' }, orders.wants) } : orders,
    buildings: over({ shrine: { level: 0, cell: null } }, buildings),
    hive: isPlain(hive) ? { ...(counted(hive) as Plain), trained: over({ melissae: 0 }, hive.trained), training: over({ melissae: 0 }, hive.training) } : hive,
    session: started(state.session),
    report: started(state.report),
  };
}
