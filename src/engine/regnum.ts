/**
 * Regnum (spec 06, Vows in levels, Queen powers and virtues: Virtues), the
 * one virtue: Lilith's first defeat redeems Malkuth, which grants it at rank
 * 1, and all credited focus deepens it at its milestones. A rank is read from
 * the defeats and planet time, never stored, so nothing takes it away. Every
 * attempt starts holding one more of the shell's shallowest ground for each rank,
 * nearest the Heart first, never a deposit, a demon, a reliquary or the shell's
 * heart, ties by key; each starts with the wax of a cell just
 * taken. They raise no unrest, since the hive begins there: the shell's unrest counts
 * from the nearest of them to the shell's heart, as from the hive's first ground.
 * Pure.
 */
import { struckAt, thinnedBy, wallsHeld } from './demon-rules';
import { byKey } from './front';
import { demonsOf } from './demons';
import { depthOf, distance, heartOf, HEART, mapCells, type ShellMap } from './map';
import { reliquariesOf } from './reliquaries';
import { shellOf, type Shell } from './shells';
import { huskTakes, unrestOf, takenWax } from './husks';
import { TUNING } from './tuning';
import { D } from './num';
import type { GameState } from './state';

/** What Regnum's rank is read from: the defeats and ☉'s time, which is all credited focus. */
export type Ranked = Pick<GameState, 'planetTime'> & { readonly ladder: Pick<GameState['ladder'], 'defeats'> };

/** Regnum's `n`th milestone of all credited hours (`n` ≥ 1): `regnum`'s, then each double the last. */
export const regnumMilestone = (n: number): number => {
  const table = TUNING.regnum;
  return n <= table.length ? table[n - 1]! : table.at(-1)! * 2 ** (n - table.length);
};

/** Regnum's rank: 0 until Lilith first falls, then one for each milestone reached, at least 1. */
export function regnumRank(state: Ranked): number {
  if (!state.ladder.defeats.some((d) => d.shell === 'lilith')) return 0;
  const hours = (state.planetTime.Sun ?? 0) / 3600;
  let n = 0;
  while (hours >= regnumMilestone(n + 1)) n++;
  return Math.max(1, n);
}

/** One of Regnum's steps: how many cells the hive begins holding, the hours of all credited focus it asks (0 for the first, Lilith's defeat), and whether it is reached. */
export interface RegnumStep {
  readonly cells: number;
  readonly hours: number;
  readonly held: boolean;
}

/** Regnum as the Tree reads it: its rank, which is its cells, the hours credited, and its steps, `least` of them and always one past the rank. The first milestone adds nothing over the defeat's cell, so the second step asks the second's hours. */
export function regnumReadout(state: Ranked, least = TUNING.regnum.length): { readonly rank: number; readonly hours: number; readonly steps: readonly RegnumStep[] } {
  const rank = regnumRank(state);
  const steps = Array.from({ length: Math.max(least, rank + 1) }, (_, i) => ({ cells: i + 1, hours: i === 0 ? 0 : regnumMilestone(i + 1), held: rank > i }));
  return { rank, hours: (state.planetTime.Sun ?? 0) / 3600, steps };
}

/**
 * The cells Regnum at `rank` begins an attempt on `shell` holding, laid out
 * as `map`: its shallowest ground nearest the Heart, never a deposit, a
 * demon, a reliquary or its heart, ties by key.
 */
export function regnumCells(shell: Shell, map: Pick<ShellMap, 'seed' | 'cells'>, rank: number): string[] {
  if (rank <= 0) return [];
  const heart = heartOf(shell);
  const demons = demonsOf(shell);
  const relics = new Set(reliquariesOf(shell, map));
  return mapCells(shell)
    .map((p) => p.key)
    .filter((k) => k !== HEART && k !== heart && map.cells[k]?.side === 'shell' && map.cells[k].yield === 1 && demons[k] === undefined && !relics.has(k))
    .sort((a, b) => depthOf(shell, a) - depthOf(shell, b) || byKey(a, b))
    .slice(0, rank);
}

/** How far the nearest of `cells`, Regnum's, lies from the shell's heart, or null with none: its unrest's zero, where it is nearer than the hive's first ground. */
export const regnumReach = (shell: Shell, cells: readonly string[]): number | null => (cells.length === 0 ? null : Math.min(...cells.map((k) => distance(shell, k, heartOf(shell)))));

/** `state`, an attempt just begun, holding Regnum's cells, each with a cell just taken's wax at the shell's unrest as it stands (on a shell that sends surges). */
export function begunWithRegnum(state: GameState): GameState {
  const shell = shellOf(state);
  const regnum = regnumCells(shell, state.map, regnumRank(state));
  if (regnum.length === 0) return state;
  const cells = { ...state.map.cells };
  for (const k of regnum) cells[k] = { ...cells[k]!, side: 'hive', hold: D(TUNING.holds.hive) };
  let { wax } = state;
  const { surges } = shell;
  if (surges !== null) {
    const unrest = unrestOf(shell, cells, state.vows, regnumReach(shell, regnum));
    const thinned = thinnedBy(shell, cells);
    wax = { ...wax, ...Object.fromEntries(regnum.filter((k) => struckAt(shell, k)).map((k) => [k, takenWax(huskTakes(surges, unrest), wallsHeld(thinned, k))])) };
  }
  return { ...state, map: { ...state.map, cells }, wax, regnum };
}
