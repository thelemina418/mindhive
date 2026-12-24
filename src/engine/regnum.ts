/**
 * Regnum (spec 06, Vows in levels, Queen powers and virtues: Virtues), the
 * one virtue: Lilith's first defeat redeems Malkuth, which grants it at rank
 * 1, and all credited focus deepens it at its milestones. A rank is read from
 * the defeats and planet time, never stored, so nothing takes it away. Every
 * attempt starts holding one more of her shallowest ground for each rank,
 * nearest the Heart first, never a deposit, a demon, a reliquary or her
 * heart, ties by key; each starts with walls for one husk, as a cell just
 * taken. They raise no alarm, since the hive begins there: her alarm counts
 * from the nearest of them to her heart, as from the hive's first ground.
 * Pure.
 */
import { thinnedBy, wallsCapOn } from './demon-rules';
import { byKey } from './front';
import { demonsOf } from './demons';
import { depthOf, distance, heartOf, HEART, mapCells, type ShellMap } from './map';
import { reliquariesOf } from './reliquaries';
import { shellById, shellOf, type Shell } from './shells';
import { alarmOf, takenWalls, wallsCap } from './husks';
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

/** Regnum's line on the Tree: `Malkuth · Regnum · 2 starting cells · the next at 50h`; before, `Malkuth · Regnum · opens when Lilith falls`. */
export function regnumLine(state: Ranked): string {
  const rank = regnumRank(state);
  if (rank === 0) return `Malkuth · Regnum · opens when ${shellById('lilith').name} falls`;
  return `Malkuth · Regnum · ${rank} ${rank === 1 ? 'starting cell' : 'starting cells'} · the next at ${regnumMilestone(rank + 1)}h`;
}

/**
 * The cells Regnum at `rank` begins an attempt on `shell` holding, laid out
 * as `map`: her shallowest ground nearest the Heart, never a deposit, a
 * demon, a reliquary or her heart, ties by key.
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

/** How far the nearest of `cells`, Regnum's, lies from her heart, or null with none: her alarm's zero, where it is nearer than the hive's first ground. */
export const regnumReach = (shell: Shell, cells: readonly string[]): number | null => (cells.length === 0 ? null : Math.min(...cells.map((k) => distance(shell, k, heartOf(shell)))));

/** `state`, an attempt just begun, holding Regnum's cells, each with walls for one husk at her alarm as it stands (on a shell that sends husks). */
export function begunWithRegnum(state: GameState): GameState {
  const shell = shellOf(state);
  const regnum = regnumCells(shell, state.map, regnumRank(state));
  if (regnum.length === 0) return state;
  const cells = { ...state.map.cells };
  for (const k of regnum) cells[k] = { ...cells[k]!, side: 'hive', hold: D(TUNING.holds.hive) };
  let walls = state.walls;
  if (shell.husks !== null) {
    const husks = shell.husks;
    const alarm = alarmOf(shell, cells, state.vows, regnumReach(shell, regnum));
    const cap = wallsCap(state.buildings, state.buildingLevels);
    const thinned = thinnedBy(shell, cells);
    walls = { ...walls, ...Object.fromEntries(regnum.map((k) => [k, takenWalls(husks, alarm, wallsCapOn(cap, thinned, k), 0)])) };
  }
  return { ...state, map: { ...state.map, cells }, walls, regnum };
}
