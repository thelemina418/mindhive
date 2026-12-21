/**
 * The rules the 2-point talismans (spec 07, #428) and the 3-point ones
 * (#433) lay on the map: where each planet's stands, read once from the
 * talismans placed, for `play` and every readout alike (`sway.ts`). A
 * 2-point talisman is one rule on its area, its cell and the cells beside
 * it; a 3-point one makes its cell a landmark the rest of the game answers
 * to. Two of the same rule reaching a cell count once: a rule, not a step.
 * ☽'s 3-point one acts through the steps instead (`dreamWeight`). Pure.
 */
import { HEART, neighbours, type Cell } from './map';
import { combIn } from './comb-levels';
import { TUNING } from './tuning';
import { areaOf } from './talismans';
import type { Planet } from './planets';
import { shellOf, type Shell } from './shells';
import { virtuesOf, type Virtuous } from './virtues';
import { pathsOf } from './paths';
import { claritasReach, nurseLevels } from './path-rules';
import { raumLevels } from './demon-rules';
import type { BuildingLevels, Buildings, Combs, Talisman, TalismanPoints } from './hive-state';
import type { GameState } from './state';

/** Where the talismans' rules hold now. */
export interface Rules {
  /** ☉'s 2-point: cells that give warmth as the Heart does. */
  readonly sources: readonly string[];
  /** ☉'s 3-point: cells whose shortest way of held cells to the Heart loses no warmth. */
  readonly ways: readonly string[];
  /** ☽'s 2-point, in a breather only: cells her husks pass over. */
  readonly passed: ReadonlySet<string>;
  /** ☿'s 2-point: cells whose taking raises no alarm, those beside it. */
  readonly quiet: ReadonlySet<string>;
  /** ☿'s 3-point: cells her husks strike before any other. */
  readonly lures: readonly string[];
  /** ♂'s 2-point: held cells whose soldiers strike her cells two away. */
  readonly far: ReadonlySet<string>;
  /** ♂'s 3-point: held cells with no cap on the soldiers striking across their edges. */
  readonly open: ReadonlySet<string>;
  /** ♃'s 2-point: cells whose building counts one level higher. */
  readonly lifted: ReadonlySet<string>;
  /** ♃'s 3-point: cells whose building costs no propolis. */
  readonly free: ReadonlySet<string>;
  /** ♄'s 2-point: cells where a wall emptied keeps its scaffold. */
  readonly kept: ReadonlySet<string>;
  /** ♄'s 3-point: cells that give their wax first for a husk striking beside them. */
  readonly shields: readonly string[];
  /** ♀'s 2-point: cells worked as a deposit. */
  readonly deposits: ReadonlySet<string>;
  /** ♀'s 3-point: cells whose comb sets a floor for every other held deposit's. */
  readonly floors: readonly string[];
  /** Not a talisman's: the soldiers Fortitudo adds across every edge (spec 06, The spheres' virtues), none when absent. */
  readonly edge?: number;
}

/** No rule anywhere. */
export const NO_RULES: Rules = {
  sources: [],
  ways: [],
  passed: new Set(),
  quiet: new Set(),
  lures: [],
  far: new Set(),
  open: new Set(),
  lifted: new Set(),
  free: new Set(),
  kept: new Set(),
  shields: [],
  deposits: new Set(),
  floors: [],
};

/** The cells `planet`'s talismans of `points` stand on in `talismans`, each once, by key. */
export const cellsOf = (talismans: readonly Talisman[], planet: Planet, points: TalismanPoints): string[] =>
  [...new Set(talismans.filter((t) => t.planet === planet && t.points === points).map((t) => t.cell))].sort();

/** The rules `talismans` lay on `shell`'s map, ☽'s 2-point one only while `breather`. */
export function rulesOf(shell: Shell, talismans: readonly Talisman[], breather: boolean): Rules {
  if (!talismans.some((t) => t.points > 1)) return NO_RULES;
  const at = (planet: Planet, points: TalismanPoints): string[] => cellsOf(talismans, planet, points);
  const area = (planet: Planet): Set<string> => new Set(at(planet, 2).flatMap((k) => areaOf(shell, k)));
  return {
    sources: at('Sun', 2),
    ways: at('Sun', 3),
    passed: breather ? area('Moon') : new Set(),
    quiet: new Set(at('Mercury', 2).flatMap((k) => neighbours(shell, k))),
    lures: at('Mercury', 3),
    far: area('Mars'),
    open: new Set(at('Mars', 3)),
    lifted: area('Jupiter'),
    free: new Set(at('Jupiter', 3)),
    kept: area('Saturn'),
    shields: at('Saturn', 3),
    deposits: new Set(at('Venus', 2).filter((k) => k !== HEART)),
    floors: at('Venus', 3),
  };
}

/** The rules the state's talismans lay now, ☽'s 2-point one only in a breather. */
export const rulesNow = (state: Pick<GameState, 'talismans' | 'ladder' | 'map' | 'session'>): Rules => rulesOf(shellOf(state), state.talismans, state.session.mode === 'breather');

/** The levels `buildings` act at (spec 07, ♃'s 2-point talisman, #428): each one level higher on a cell of `lifted`, past its top level too; its build-up, needs and price stay those of the level it stands at, which `levels` keeps. */
export function levelsActing(buildings: Buildings, levels: BuildingLevels, lifted: ReadonlySet<string>): BuildingLevels {
  if (lifted.size === 0) return levels;
  const out: Record<string, BuildingLevels[string]> = { ...levels };
  for (const key of Object.keys(buildings)) if (lifted.has(key)) out[key] = { level: (levels[key]?.level ?? 1) + 1, work: levels[key]?.work ?? 0 };
  return out;
}

/** The levels the state's buildings act at now (`levelsActing`), a nursery inside Claritas's reach one higher under Yod (`nurseLevels`, spec 06, The paths' virtues), and the building an awake Raum picks one lower (`raumLevels`, spec 02, The shells' demons). */
export const levelsNow = (state: Pick<GameState, 'talismans' | 'ladder' | 'map' | 'session' | 'buildings' | 'buildingLevels' | 'woken'> & Virtuous): BuildingLevels => {
  const paths = pathsOf(state);
  const shell = shellOf(state);
  return raumLevels(shell, state.map.cells, state.buildings, nurseLevels(shell, state.buildings, levelsActing(state.buildings, state.buildingLevels, rulesNow(state).lifted), paths, claritasReach(virtuesOf(state), paths)), state.woken);
};

type Cells = Readonly<Record<string, Cell>>;

/** Whether `key` is a deposit under `deposits` (♀'s 2-point talismans): a cell of yield above 1 or one worked as a deposit, never the Heart. */
export const isDeposit = (cells: Cells, deposits: ReadonlySet<string>, key: string): boolean => key !== HEART && ((cells[key]?.yield ?? 0) > 1 || deposits.has(key));

/** `cells` with each of ♀'s 2-point talismans' cells worked as a deposit of yield `talismans.deposit` (#428), its own yield where higher; the very same cells with none. */
export function asDeposits(cells: Cells, deposits: ReadonlySet<string>): Cells {
  if (deposits.size === 0) return cells;
  const out: Record<string, Cell> = { ...cells };
  for (const k of deposits) if (out[k] !== undefined && out[k]!.yield < TUNING.talismans.deposit) out[k] = { ...out[k]!, yield: TUNING.talismans.deposit };
  return out;
}

/**
 * The comb levels that act (spec 04, Combs and propolis; spec 07, #428,
 * #433): a comb on a cell that is no deposit now sleeps, keeping its level
 * (♀'s 2-point talisman gone from it), and with ♀'s 3-point talisman on a
 * deposit no held deposit's comb counts lower than one level below the comb
 * under it. `combs` keeps the levels raised; none is raised or paid for here.
 */
export function combsActing(cells: Cells, combs: Combs, rules: Pick<Rules, 'deposits' | 'floors'>): Combs {
  const deposit = (k: string): boolean => isDeposit(cells, rules.deposits, k);
  const out: Record<string, number> = {};
  for (const [k, level] of Object.entries(combs)) if (deposit(k)) out[k] = level;
  for (const f of rules.floors) {
    const floor = deposit(f) ? combIn(combs, f) - 1 : 0;
    if (floor > 0) for (const k of Object.keys(cells)) if (k !== f && cells[k]!.side === 'hive' && deposit(k)) out[k] = Math.max(out[k] ?? 0, floor);
  }
  return out;
}

/** The comb levels that act now (`combsActing`). */
export const combsNow = (state: Pick<GameState, 'talismans' | 'ladder' | 'map' | 'session' | 'combs'>): Combs => combsActing(state.map.cells, state.combs, rulesNow(state));
