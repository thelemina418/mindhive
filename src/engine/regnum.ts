/**
 * Regnum's cells (spec 06, Vows in levels, Queen powers and virtues:
 * Virtues): every attempt starts holding one more of her shallowest ground
 * for each of Regnum's ranks, nearest the Heart first, never a deposit, an
 * elite, a reliquary or her heart, ties by key; each starts with walls for
 * one husk, as a cell just taken. They raise no alarm, since the hive begins
 * there: her alarm counts from the nearest of them to her heart, as from the
 * hive's first ground. Ubertas's combs are laid at the same start. Pure.
 */
import { byKey } from './front';
import { elitesOf } from './elites';
import { depthOf, distance, heartOf, HEART, mapCells, type ShellMap } from './map';
import { reliquariesOf } from './reliquaries';
import { shellOf, type Shell } from './shells';
import { alarmOf, takenWalls, wallsCap } from './husks';
import { silenceAt, virtuesOf } from './virtues';
import { TUNING } from './tuning';
import { D } from './num';
import type { GameState } from './state';

/** The cells Regnum at `rank` begins an attempt on `shell` holding, laid out as `map`: her shallowest ground nearest the Heart, never a deposit, an elite, a reliquary or her heart, ties by key. */
export function regnumCells(shell: Shell, map: Pick<ShellMap, 'seed' | 'cells'>, rank: number): string[] {
  if (rank <= 0) return [];
  const heart = heartOf(shell);
  const elites = elitesOf(shell);
  const relics = new Set(reliquariesOf(shell, map));
  return mapCells(shell)
    .map((p) => p.key)
    .filter((k) => k !== HEART && k !== heart && map.cells[k]?.side === 'shell' && map.cells[k]?.yield === 1 && elites[k] === undefined && !relics.has(k))
    .sort((a, b) => depthOf(shell, a) - depthOf(shell, b) || byKey(a, b))
    .slice(0, rank);
}

/** How far the nearest of `cells`, Regnum's, lies from her heart, or null with none: her alarm's zero, where it is nearer than the hive's first ground. */
export const regnumReach = (shell: Shell, cells: readonly string[]): number | null => (cells.length === 0 ? null : Math.min(...cells.map((k) => distance(shell, k, heartOf(shell)))));

/**
 * `state`, an attempt just begun, with the virtues that act at its start
 * (spec 06, The spheres' virtues): Regnum's cells held, each with walls for
 * one husk at her alarm as it stands (on a shell that sends husks), and
 * every deposit's comb at Ubertas's rank, held or not.
 */
export function begunWithVirtues(state: GameState): GameState {
  const virtues = virtuesOf(state);
  const shell = shellOf(state);
  const regnum = regnumCells(shell, state.map, virtues.regnum);
  const cells = { ...state.map.cells };
  for (const k of regnum) cells[k] = { ...cells[k]!, side: 'hive', hold: D(TUNING.holds.hive) };
  let walls = state.walls;
  if (shell.husks !== null && regnum.length > 0) {
    const alarm = alarmOf(shell, cells, state.vows, { lower: silenceAt(virtues.silentium), began: regnumReach(shell, regnum) });
    const start = takenWalls(shell.husks, alarm, wallsCap(state.buildings, state.buildingLevels), 0);
    walls = { ...walls, ...Object.fromEntries(regnum.map((k) => [k, start])) };
  }
  const combs = virtues.ubertas > 0 ? Object.fromEntries(Object.keys(cells).filter((k) => k !== HEART && cells[k]!.yield > 1).map((k) => [k, virtues.ubertas])) : state.combs;
  return { ...state, map: { ...state.map, cells }, walls, combs, regnum };
}
