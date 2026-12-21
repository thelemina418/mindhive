/**
 * Regnum's cells (spec 06, Vows in levels, Queen powers and virtues:
 * Virtues): every attempt starts holding one more of her shallowest ground
 * for each of Regnum's ranks, nearest the Heart first, never a deposit, an
 * demon, a reliquary or her heart, ties by key; each starts with walls for
 * one husk, as a cell just taken. They raise no alarm, since the hive begins
 * there: her alarm counts from the nearest of them to her heart, as from the
 * hive's first ground. Ubertas's combs are laid at the same start. Pure.
 */
import { thinnedBy, wallsCapOn } from './demon-rules';
import { byKey } from './front';
import { demonsOf } from './demons';
import { depthOf, distance, heartOf, HEART, mapCells, neighbours, type ShellMap } from './map';
import { pathsOf } from './paths';
import { claritasReach, inReach } from './path-rules';
import { reliquariesOf } from './reliquaries';
import { shellOf, type Shell } from './shells';
import { alarmOf, takenWalls, wallsCap } from './husks';
import { silenceAt, virtuesOf } from './virtues';
import { TUNING } from './tuning';
import { D } from './num';
import type { GameState } from './state';

/**
 * The cells Regnum at `rank` begins an attempt on `shell` holding, laid out
 * as `map`: her shallowest ground nearest the Heart, never a deposit, an
 * demon, a reliquary or her heart, ties by key. With Qoph open (`qoph`,
 * spec 06, The paths' virtues) they run first from the hive's ground toward
 * the deposit nearest the Heart (`qophWay`), taking it once they have cells
 * enough to arrive, and the rest are laid as before.
 */
export function regnumCells(shell: Shell, map: Pick<ShellMap, 'seed' | 'cells'>, rank: number, qoph = false): string[] {
  if (rank <= 0) return [];
  const free = freeOf(shell, map);
  const way = qoph ? qophWay(shell, map, free).slice(0, rank) : [];
  const rest = mapCells(shell)
    .map((p) => p.key)
    .filter((k) => free(k) && map.cells[k]?.yield === 1 && !way.includes(k))
    .sort((a, b) => depthOf(shell, a) - depthOf(shell, b) || byKey(a, b));
  return [...way, ...rest].slice(0, rank);
}

/** Whether Regnum may begin on `key`: a cell of hers, never the Heart, her heart, a demon or a reliquary. */
function freeOf(shell: Shell, map: Pick<ShellMap, 'seed' | 'cells'>): (key: string) => boolean {
  const heart = heartOf(shell);
  const demons = demonsOf(shell);
  const relics = new Set(reliquariesOf(shell, map));
  return (k) => k !== HEART && k !== heart && map.cells[k]?.side === 'shell' && demons[k] === undefined && !relics.has(k);
}

/**
 * Qoph's way (spec 06, The paths' virtues): the cells from the hive's ground
 * to the deposit nearest the Heart (by depth, then key), the deposit last,
 * each one step shallower than the last by her shallowest ground, ties by
 * key, over no other deposit; the next deposit where one has no such way;
 * none when no deposit has.
 */
export function qophWay(shell: Shell, map: Pick<ShellMap, 'seed' | 'cells'>, free: (key: string) => boolean = freeOf(shell, map)): string[] {
  const deposits = Object.keys(map.cells).filter((k) => free(k) && map.cells[k]!.yield > 1).sort((a, b) => depthOf(shell, a) - depthOf(shell, b) || byKey(a, b));
  for (const deposit of deposits) {
    const way = [deposit];
    for (let at = deposit; ; ) {
      const shallower = [...neighbours(shell, at)].filter((n) => depthOf(shell, n) === depthOf(shell, at) - 1).sort(byKey);
      if (shallower.some((n) => map.cells[n]?.side === 'hive')) return way.reverse();
      const next = shallower.find((n) => free(n) && map.cells[n]?.yield === 1);
      if (next === undefined) break;
      way.push((at = next));
    }
  }
  return [];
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
  const paths = pathsOf(state);
  const shell = shellOf(state);
  const regnum = regnumCells(shell, state.map, virtues.regnum, paths.has('qoph'));
  const cells = { ...state.map.cells };
  for (const k of regnum) cells[k] = { ...cells[k]!, side: 'hive', hold: D(TUNING.holds.hive) };
  let walls = state.walls;
  if (shell.husks !== null && regnum.length > 0) {
    const lower = silenceAt(virtues.silentium) + (paths.has('shin') ? regnum.length : 0);
    const alarm = alarmOf(shell, cells, state.vows, { lower, began: regnumReach(shell, regnum), deposits: paths.has('peh'), fallen: paths.has('mem') });
    const [cap, thinned, husks] = [wallsCap(state.buildings, state.buildingLevels), thinnedBy(shell, cells), shell.husks];
    walls = { ...walls, ...Object.fromEntries(regnum.map((k) => [k, takenWalls(husks, alarm, wallsCapOn(cap, thinned, k), 0)])) };
  }
  // Under Nun a deposit inside Claritas's reach starts one level higher (spec 06, The paths' virtues).
  const reach = paths.has('nun') ? claritasReach(virtues, paths) : 0;
  const combs = virtues.ubertas > 0 ? Object.fromEntries(Object.keys(cells).filter((k) => k !== HEART && cells[k]!.yield > 1).map((k) => [k, virtues.ubertas + (inReach(shell, reach, k) ? 1 : 0)])) : state.combs;
  return { ...state, map: { ...state.map, cells }, walls, combs, regnum };
}
