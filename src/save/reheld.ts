/**
 * A shell's numbers changed under an attempt on it, as migrations bring it
 * (#480, #482, #483): its cells keep the share of their full hold they had, and its
 * next surge comes no later than its surges come now. What doesn't fit is
 * passed on for the shape check to reject.
 */
import { vigilSteps } from './vigil-migration';
import { unrestOf, depthOf, fullShellHold, groundOf, HEART, heartOf, surgeEvery, regnumReach, shellById, type GameState, type Shell, type ShellId } from '../engine/engine';
import { D } from '../engine/num';
import { decode, encode } from './codec';
import { isPlain, type Plain } from './shape';

/** What a shell's cells hold in full: `base × growth^depth`, the shell's heart × `heart`. A Malphas's factor is left out: it is the same before and now. */
export interface Holds {
  readonly base: number;
  readonly growth: number;
  readonly heart: number;
}

type Cells = GameState['map']['cells'];

/** `id`'s shell on the ground the save's map was laid out on, with its cells decoded; null for an attempt on another shell, or a state that doesn't fit. */
export function attemptOn(state: Plain, id: ShellId): { shell: Shell; cells: Cells } | null {
  if (!isPlain(state.ladder) || state.ladder.shell !== id) return null;
  if (!isPlain(state.map) || !isPlain(state.map.cells) || !Object.values(state.map.cells).every(isPlain) || state.map.cells[HEART] === undefined) return null;
  const cells = decode(state.map.cells) as Cells;
  const shell = groundOf(shellById(id), cells);
  return Object.keys(cells).every((key) => shell.formation.cells.includes(key)) ? { shell, cells } : null;
}

/** The map of an attempt on `id`, whose cells held `was` in full before: the shell's cells at the share of their full hold they had, on its holds now, or on `to`, those of the version a migration brings it to where a later one changes them again. One already at its full hold now was laid out by an older migration, and keeps it. */
export function reheld(state: Plain, id: ShellId, was: Holds, to?: Holds): unknown {
  const on = attemptOn(state, id);
  if (on === null || !isPlain(state.map) || !isPlain(state.map.cells)) return state.map;
  const { shell, cells } = on;
  const holds = to ?? shell.holds;
  const again = Object.fromEntries(
    Object.entries(state.map.cells).map(([key, cell]) => {
      const { side, hold } = cells[key]!;
      if (side !== 'shell' || typeof hold?.eq !== 'function' || hold.eq(fullShellHold(shell, key))) return [key, cell];
      const depth = depthOf(shell, key);
      const full = (h: Holds): number => h.base * h.growth ** depth * (key === heartOf(shell) ? h.heart : 1);
      const by = full(holds) / full(was);
      return [key, { ...(cell as Plain), hold: encode(D(Math.min(fullShellHold(shell, key).toNumber(), hold.toNumber() * by))) }];
    }),
  );
  return { ...state.map, cells: again };
}

/** The husks of an attempt on `id`: those flying fly on, and the shell's next surge is no further off than its surges come now. */
export function sending(state: Plain, id: ShellId): unknown {
  const on = attemptOn(state, id);
  if (on === null || !isPlain(state.husks) || typeof state.husks.next !== 'number' || !isPlain(state.vows)) return state.husks;
  const regnum = Array.isArray(state.regnum) ? state.regnum.filter((k): k is string => typeof k === 'string' && k in on.cells) : [];
  return { ...state.husks, next: Math.min(state.husks.next, surgeEvery(on.shell.surges!, unrestOf(on.shell, on.cells, regnumReach(on.shell, regnum)) + vigilSteps(state.vows))) };
}
