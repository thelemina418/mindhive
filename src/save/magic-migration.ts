/**
 * Version 40 of the save (spec 09, The two arms; #482): the Shrine and the
 * melissae, and Gamaliel's own holds and raids. Apart from `migrations.ts`
 * for its length. What doesn't fit is passed on for the shape check to
 * reject.
 */
import { alarmOf, depthOf, fullShellHold, groundOf, HEART, heartOf, isShellId, raidEvery, regnumReach, shellById, type GameState, type Shell } from '../engine/engine';
import { D } from '../engine/num';
import { decode, encode } from './codec';
import { isPlain, type Plain } from './shape';

/** What a cell of Gamaliel's held in full at version 39, as the ladder derived it: `base × growth^depth`, her heart as the rest. A Malphas's factor is the same now and leaves her cells' shares be. */
const WAS = { base: 17000 * 0.05572, growth: 1.125 } as const;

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

type Cells = GameState['map']['cells'];

/** Gamaliel on the ground the save's map was laid out on, with its cells decoded; null for an attempt on another shell, or a state that doesn't fit. */
function onGamaliel(state: Plain): { shell: Shell; cells: Cells } | null {
  if (!isPlain(state.ladder) || !isShellId(state.ladder.shell) || state.ladder.shell !== 'gamaliel') return null;
  if (!isPlain(state.map) || !isPlain(state.map.cells) || !Object.values(state.map.cells).every(isPlain) || state.map.cells[HEART] === undefined) return null;
  const cells = decode(state.map.cells) as Cells;
  const shell = groundOf(shellById('gamaliel'), cells);
  return Object.keys(cells).every((key) => shell.formation.cells.includes(key)) ? { shell, cells } : null;
}

/** Her cells at the share of their full hold they had, on her holds now. One already at its full hold now was laid out by an older migration, and keeps it. */
function reheld(state: Plain): unknown {
  const on = onGamaliel(state);
  if (on === null || !isPlain(state.map) || !isPlain(state.map.cells)) return state.map;
  const { shell, cells } = on;
  const { holds } = shell;
  const again = Object.fromEntries(
    Object.entries(state.map.cells).map(([key, cell]) => {
      const { side, hold } = cells[key]!;
      if (side !== 'shell' || typeof hold?.eq !== 'function' || hold.eq(fullShellHold(shell, key))) return [key, cell];
      const depth = depthOf(shell, key);
      const by = (holds.base * holds.growth ** depth * (key === heartOf(shell) ? holds.heart : 1)) / (WAS.base * WAS.growth ** depth);
      return [key, { ...(cell as Plain), hold: encode(D(Math.min(fullShellHold(shell, key).toNumber(), hold.toNumber() * by))) }];
    }),
  );
  return { ...state.map, cells: again };
}

/** Her husks: those flying fly on, and her next raid is no further off than her raids come now. */
function sending(state: Plain): unknown {
  const on = onGamaliel(state);
  if (on === null || !isPlain(state.husks) || typeof state.husks.next !== 'number' || !isPlain(state.vows)) return state.husks;
  const regnum = Array.isArray(state.regnum) ? state.regnum.filter((k): k is string => typeof k === 'string' && k in on.cells) : [];
  return { ...state.husks, next: Math.min(state.husks.next, raidEvery(on.shell.raids!, alarmOf(on.shell, on.cells, state.vows, regnumReach(on.shell, regnum)))) };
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
    map: reheld(state),
    husks: sending(state),
    orders: isPlain(orders) ? { ...orders, wants: over({ melissae: 'all' }, orders.wants) } : orders,
    buildings: over({ shrine: { level: 0, cell: null } }, buildings),
    hive: isPlain(hive) ? { ...(counted(hive) as Plain), trained: over({ melissae: 0 }, hive.trained), training: over({ melissae: 0 }, hive.training) } : hive,
    session: started(state.session),
    report: started(state.report),
  };
}
