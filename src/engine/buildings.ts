/**
 * Buildings (spec 04, Buildings): what each kind costs, the allowance, where
 * the hive deploys each kind (`deploySite`, the one rule deployment, the
 * Inspector and the pace runner share), and when the build plan is
 * disclosed. `play` deploys from the plan through `siteOn` and `ready`. Pure.
 */
import { gte, type Num } from './num';
import { HEART, type Cell } from './map';
import { byRally } from './rally';
import { TUNING } from './tuning';
import { BUILDING_KINDS, type BuildingKind, type BuildPlan, type ByKind, type GameState } from './state';

/** The honey a kind costs to deploy. */
export const price = (kind: BuildingKind): number => TUNING[kind].price;

/** The allowance points a standing building of `kind` costs. */
export const points = (kind: BuildingKind): number => TUNING[kind].points;

/** The points the standing `buildings` cost in all. */
export const pointsUsed = (buildings: Readonly<Record<string, BuildingKind>>): number => Object.values(buildings).reduce((n, kind) => n + points(kind), 0);

/** The allowance (spec 04, Buildings): the points standing buildings cost, and the budget, one in this chunk. */
export const allowance = (state: GameState): { used: number; total: number } => ({ used: pointsUsed(state.buildings), total: TUNING.allowance });

/** All of a count by kind. */
export const total = (counts: ByKind): number => BUILDING_KINDS.reduce((n, kind) => n + counts[kind], 0);

/** The held cells a building may stand on: no building on them, never the Heart. */
const freeHeld = (cells: Readonly<Record<string, Cell>>, buildings: Readonly<Record<string, BuildingKind>>): string[] =>
  Object.keys(cells).filter((key) => key !== HEART && cells[key]!.side === 'hive' && buildings[key] === undefined);

/** Each kind's rule: the candidates ranked, best first, before the rally tie-break. Null for a kind with no site yet. */
const RANKS: Readonly<Record<BuildingKind, ((cells: Readonly<Record<string, Cell>>) => (a: string, b: string) => number) | null>> = {
  // The richest free cell by yield: a deposit when one is free, else plain ground.
  comb: (cells) => (a, b) => cells[b]!.yield - cells[a]!.yield,
  // The fort's site comes with the fort.
  fort: null,
};

/**
 * Where `kind` would deploy on `cells` with `buildings` standing: the best
 * free held cell by the kind's rule, ties toward `rally`, then by key; null
 * with none. `play`'s form of `deploySite`.
 */
export function siteOn(cells: Readonly<Record<string, Cell>>, buildings: Readonly<Record<string, BuildingKind>>, kind: BuildingKind, rally: string | null): string | null {
  const rank = RANKS[kind];
  if (rank === null) return null;
  const by = rank(cells);
  const tie = byRally(rally);
  return freeHeld(cells, buildings).sort((a, b) => by(a, b) || tie(a, b))[0] ?? null;
}

/** Where the hive would deploy `kind` now (spec 04, Buildings), or null with no site for it. */
export const deploySite = (state: GameState, kind: BuildingKind): string | null => siteOn(state.map.cells, state.buildings, kind, state.orders.rally);

/**
 * The plan's next kind, when the hive can pay its honey and its points are
 * free; null while the plan waits on it for either, or is empty. Where it
 * stands is `siteOn`'s to say.
 */
export function ready(plan: BuildPlan, used: number, honey: Num): BuildingKind | null {
  const kind = plan.kinds[plan.next];
  if (kind === undefined || used + points(kind) > TUNING.allowance || !gte(honey, price(kind))) return null;
  return kind;
}

/** The plan once its next kind has deployed: on to the kind after it, cycling. */
export const advancePlan = (plan: BuildPlan): BuildPlan => ({ ...plan, next: (plan.next + 1) % plan.kinds.length });

/** Whether the build plan is disclosed (spec 04, Settled): honey reaches the cheapest kind's price, or any building has deployed. */
export const showsBuildPlan = (state: GameState): boolean => gte(state.honey, Math.min(...BUILDING_KINDS.map(price))) || total(state.hive.deployed) > 0;
