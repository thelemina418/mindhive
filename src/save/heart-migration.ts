/**
 * Versions 43 and 44 of the save. At 43 (ADR 0036; #520) a building is the
 * Heart's and stands on no cell. At 44 (#521) the training queue is a list of the next bees. Apart from `migrations.ts` for its length. What doesn't
 * fit is passed on for the shape check to reject.
 */
import { reheld, type Holds } from './reheld';
import { isPlain, type Plain } from './shape';

/** What Propylaia's cells held in full at version 42, before one level of the Heart's cell strengthened every caste. */
const PROPYLAIA_UNDER: Holds = { base: 990, growth: 1.055, heart: 1.5 };

/** `x` without its `field`; anything but an object is passed on. */
const without = (x: unknown, field: string): unknown => (isPlain(x) ? (({ [field]: _, ...rest }) => rest)(x) : x);

/** A session or a report, the start it kept and its first half's counting no buildings stopped. */
function started(holder: unknown): unknown {
  if (!isPlain(holder)) return holder;
  const { from, half } = holder;
  return {
    ...holder,
    ...(from === undefined ? {} : { from: without(from, 'buildingsLost') }),
    ...(isPlain(half) ? { half: { ...half, from: without(half.from, 'buildingsLost'), to: without(half.to, 'buildingsLost') } } : {}),
  };
}

/** The builders' orders: those sent under the buildings go to the Heart. */
const sent = (orders: Plain): Plain => (orders.priority === 'buildings' ? { ...orders, priority: 'heart' } : orders);

/**
 * A version 42 state at version 43. Every building keeps its level, one she
 * had stopped too, and leaves its cell, which keeps its own levels and is
 * the workers' again. The count of buildings stopped is gone. On Propylaia,
 * who holds more now, each cell of hers keeps the share of its hold it had. Nothing else is touched: the hive plays on where it stood.
 */
export function withHeart(state: unknown): unknown {
  if (!isPlain(state)) return state;
  const { buildings, orders } = state;
  const id = isPlain(state.ladder) ? state.ladder.shell : null;
  return {
    ...state,
    map: id === 'propylaia' ? reheld(state, id, PROPYLAIA_UNDER) : state.map,
    buildings: isPlain(buildings) ? Object.fromEntries(Object.entries(buildings).map(([kind, b]) => [kind, without(b, 'cell')])) : buildings,
    orders: isPlain(orders) ? sent(orders) : orders,
    hive: without(state.hive, 'buildingsLost'),
    session: started(state.session),
    report: started(state.report),
  };
}

/**
 * A version 43 state at version 44. Its training queue ranked the castes,
 * which says nothing of how many bees are to come next, so the list that
 * takes its place starts empty.
 */
export const withQueue = (state: unknown): unknown => (isPlain(state) && isPlain(state.orders) ? { ...state, orders: { ...state.orders, queue: [] } } : state);
