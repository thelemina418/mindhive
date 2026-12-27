/**
 * The shell's push back as the player reads it (spec 09, Push back; The panel): the shell's
 * unrest with what its next step brings, its next surge, and each of the
 * hive's cells of the front with its walls and whether the next surge is
 * bound for it. Shown only on a shell that sends surges. The rules are
 * `husks.ts`'s. Pure.
 */
import { surgeOn, sendersOf, thinnedBy, wallsHeld } from './demon-rules';
import { unrestOf, unrestZero, byWax, huskTakes, surgeEvery, surgeSize, surgesOf, stands, wallsIn, waxOn, waxPrice } from './husks';
import { actingNow } from './hero-rules';
import { shellOf } from './shells';
import { huskPace, secondsAhead } from './rates';
import { regnumReach } from './regnum';
import { vowUnrest } from './vows';
import type { GameState } from './state';
import { stoodOf } from './work-rules';

/** Whether the shell's unrest, its surges and the hive's wax show: the shell attempted sends surges (spec 09, The panel). */
export const showsWalls = (state: GameState): boolean => shellOf(state).surges !== null;

/** The shell's unrest now (`unrestOf`), Vigil's steps among it: 0 on a shell that sends no surges. */
export const unrest = (state: GameState): number => unrestOf(shellOf(state), state.map.cells, state.vows, regnumReach(shellOf(state), state.regnum));

/** The most the shell's unrest can reach by the ground on this shell now: every step from the hive's start (Regnum's cells among it) to the cell beside its heart, Vigil's among them. */
export const unrestTop = (state: GameState): number => {
  const shell = shellOf(state);
  return Math.max(0, unrestZero(shell, regnumReach(shell, state.regnum)) - 1) + vowUnrest(state.vows);
};

/** One of the hive's cells a husk may strike, as the map and the Inspector read it: its walls standing whole, the share of the wall after them laid (null with none begun, or all it holds standing), what it holds, its wax, whether it stands a husk now, by that or under a Sanctuary, and whether the next surge, sent now, would strike it. */
export interface FrontWalls {
  readonly key: string;
  readonly full: number;
  readonly part: number | null;
  readonly holds: number;
  readonly wax: number;
  readonly stands: boolean;
  readonly next: boolean;
}

/** What a step of the shell's unrest sets: the seconds between surges, the husks of one, the wax a husk takes (a wall's worth), and the honey a wax costs. */
export interface UnrestStep {
  readonly every: number;
  readonly size: number;
  readonly takes: number;
  readonly price: number;
}

/** The shell's unrest as read: its step now and what it sets, what the next step would, and the real seconds to its next surge, those a Stillness holds it for among them. */
export interface UnrestReadout extends UnrestStep {
  readonly unrest: number;
  readonly next: UnrestStep;
  readonly due: number;
}

/** The shell's unrest now, with what its next step brings, each Vepar's husk counted among a surge's; null on a shell that sends no surges. */
export function unrestReadout(state: GameState): UnrestReadout | null {
  const { surges } = shellOf(state);
  if (surges === null) return null;
  const a = unrest(state);
  // Each husk of a surge strikes a different cell, so no more come than there are cells to strike.
  const order = byWax(shellOf(state), state.map.cells, state.wax);
  const vepars = sendersOf(shellOf(state), state.map.cells, state.woken);
  const size = (n: number): number => Math.max(1, surgeOn(order, surgeSize(surges, n), vepars).length);
  const step = (n: number): UnrestStep => ({ every: surgeEvery(surges, n), size: size(n), takes: huskTakes(surges, n), price: waxPrice(n) });
  return { unrest: a, ...step(a), next: step(a + 1), due: secondsAhead(state, (state.hero?.uses.stillness?.left ?? 0) + Math.max(0, state.husks.next) / huskPace(state)) };
}

/** Each of the hive's cells a husk may strike, in the order a surge strikes them (`byWax`), with its walls; none on a shell that sends no surges, and none once its heart has fallen. */
export function frontWalls(state: GameState): FrontWalls[] {
  const shell = shellOf(state);
  const surges = surgesOf(state);
  if (surges === null) return [];
  const a = unrest(state);
  const takes = huskTakes(surges, a);
  const thinned = thinnedBy(shell, state.map.cells);
  const { sanctuary: safe } = actingNow(state);
  const { rampart: ramparts } = stoodOf(state);
  const order = byWax(shell, state.map.cells, state.wax);
  const struck = new Set(surgeOn(order, surgeSize(surges, a), sendersOf(shell, state.map.cells, state.woken)).map((h) => h.target));
  return order.map((key) => {
    const wax = waxOn(state.wax, key);
    const holds = wallsHeld(thinned, key, ramparts);
    const full = wallsIn(wax, takes, holds);
    const part = full >= holds ? 0 : wax / takes - full;
    return { key, full, part: part > 1e-6 ? part : null, holds, wax, stands: safe.has(key) || stands(wax, takes), next: struck.has(key) };
  });
}
