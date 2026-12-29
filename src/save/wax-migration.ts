/**
 * Version 39 of the save (spec 09, Push back; #479): her husks come in
 * surges, chandlers lay the wax, and a wall is the wax one husk takes. Apart
 * from `migrations.ts` for its length. What doesn't fit is passed on for the
 * shape check to reject.
 */
import { vigilSteps } from './vigil-migration';
import { unrestOf, HEART, huskTakes, isShellId, surgeEvery, regnumReach, shellById, struckable, thinnedBy, wallsHeld, type GameState, type Shell } from '../engine/engine';
import { D } from '../engine/num';
import { encode } from './codec';
import { isPlain, type Plain } from './shape';

/** The wax of one wall at version 38, whatever a husk took. */
const OLD_WALL = 100;

/** `x` with `under` beneath what it holds; anything but an object is passed on. */
const over = (under: Plain, x: unknown): unknown => (isPlain(x) ? { ...under, ...x } : x);

/** What the hive counted, on the new counts: the honey its scaffolds took is honey that went to wax, and no raid was counted. */
function recounted(tally: unknown): unknown {
  if (!isPlain(tally)) return tally;
  const { scaffolds: _scaffolds, wallsEmptied: _emptied, scaffoldHoney, ...rest } = tally;
  return { waxHoney: scaffoldHoney ?? encode(D(0)), raids: 0, ...rest, trained: over({ chandlers: 0 }, rest.trained) };
}

/** The hive, or the start a report kept of it, with the Chandlery and the counts. */
const counted = (kept: unknown): unknown =>
  isPlain(kept) ? { ...kept, buildingsLost: over({ chandlery: 0 }, kept.buildingsLost), ...('tally' in kept ? { tally: recounted(kept.tally) } : {}) } : kept;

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

/** Her unrest as the save's ground stands, or null for a shell that sends no surges or a state that doesn't fit. */
function roused(state: Plain): { shell: Shell; cells: GameState['map']['cells']; unrest: number } | null {
  if (!isPlain(state.ladder) || !isShellId(state.ladder.shell) || !isPlain(state.map) || !isPlain(state.map.cells) || !isPlain(state.vows)) return null;
  const shell = shellById(state.ladder.shell);
  const cells = state.map.cells as GameState['map']['cells'];
  if (shell.surges === null || !Object.values(cells).every(isPlain) || cells[HEART] === undefined) return null;
  const regnum = Array.isArray(state.regnum) ? state.regnum.filter((k): k is string => typeof k === 'string' && k in cells) : [];
  return { shell, cells, unrest: unrestOf(shell, cells, regnumReach(shell, regnum)) + vigilSteps(state.vows) };
}

/** The wax on each cell: as many walls as it had, each now what a husk takes, a part-filled one as much of its own. Cells her surges never strike keep none. */
function rewaxed(state: Plain): Record<string, number> {
  const now = roused(state);
  if (now === null || !isPlain(state.walls)) return {};
  const { shell, cells, unrest } = now;
  const takes = huskTakes(shell.surges!, unrest);
  const thinned = thinnedBy(shell, cells);
  const out: Record<string, number> = {};
  for (const key of struckable(shell, cells)) {
    const was = state.walls[key];
    if (isPlain(was) && typeof was.wax === 'number' && was.wax > 0) out[key] = Math.min(wallsHeld(thinned, key), was.wax / OLD_WALL) * takes;
  }
  return out;
}

/** Her husks: those flying fly on, and the next surge is no further off than surges come. */
function sending(state: Plain): unknown {
  const now = roused(state);
  if (now === null || !isPlain(state.husks) || typeof state.husks.next !== 'number') return state.husks;
  return { ...state.husks, next: Math.min(state.husks.next, surgeEvery(now.shell.surges!, now.unrest)) };
}

/**
 * A version 38 state at version 39. The hive plays on where it stood: its
 * ground, bees and honey are untouched, each wall it had is a wall now, and
 * it has no Chandlery yet, with all the chandlers it has room for wanted.
 * Scaffolds and the walls to keep are gone. A state an older migration began
 * again is already in this shape and keeps it.
 */
export function withWaxLaid(state: unknown): unknown {
  if (!isPlain(state)) return state;
  const { walls: _walls, ...rest } = state;
  const { orders, hive, buildings } = state;
  const { keep: _keep, ...kept } = isPlain(orders) ? orders : {};
  return {
    ...rest,
    wax: isPlain(state.wax) ? state.wax : rewaxed(state),
    husks: sending(state),
    orders: isPlain(orders) ? { ...kept, wants: over({ chandlers: 'all' }, orders.wants) } : orders,
    buildings: over({ chandlery: { level: 0, cell: null } }, buildings),
    hive: isPlain(hive) ? { ...(counted(hive) as Plain), trained: over({ chandlers: 0 }, hive.trained), training: over({ chandlers: 0 }, hive.training) } : hive,
    session: started(state.session),
    report: started(state.report),
  };
}
