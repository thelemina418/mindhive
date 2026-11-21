import type { Milestone, Strategy } from './run';
import {
  apply,
  planetLevel,
  CATALOGUE,
  cellsWithin,
  HEART,
  HIVE_RADIUS,
  isFree,
  keyOf,
  remaining,
  ring,
  shortestChain,
  VARIETIES,
  type GameState,
  type Hex,
  type Planet,
  type Variety,
} from '../engine/engine';

/**
 * The pace runner's registries. Each chunk adds its milestones (with targets
 * from progression-map.md) and its tending moves here; the runner loop never
 * changes.
 */

/** Chunk 01 has no progression yet: one placeholder so the timeline has a row. */
const foundationMilestones: Milestone[] = [
  {
    id: 'first-flow-session',
    label: 'First flow session (placeholder)',
    target: '—',
    reached: (s) => s.credited >= 50 * 60,
  },
];

/**
 * A planet level reached. Its target is the hours on that planet that
 * progression-map.md sets for the level, written in here (not read from the
 * tuning), so the report shows the map beside what the engine does.
 */
function levelMilestone(planet: Planet, symbol: string, level: number, mapHours: string): Milestone {
  return {
    id: `level-${planet.toLowerCase()}-${level}`,
    label: `${symbol} level ${level}`,
    target: `${mapHours}h on ${symbol}`,
    reached: (s) => planetLevel(s.planetTime[planet] ?? 0) >= level,
  };
}

/** Chunk 03: planet levels from credited flow time (thresholds 0.5, 1.5, 3… hours). */
const cadenceMilestones: Milestone[] = [
  levelMilestone('Sun', '☉', 1, '0.5'),
  levelMilestone('Sun', '☉', 3, '3'),
  levelMilestone('Moon', '☽', 1, '0.5'),
];

/** A glyph the allowance still has room for: one entry per unplaced glyph. */
function unplaced(state: GameState): Variety[] {
  const out: Variety[] = [];
  for (const planet of Object.keys(state.hive.allowance.planets) as Planet[]) {
    const variety = VARIETIES[planet]?.[0];
    if (variety) for (let n = remaining(state.hive, planet); n > 0; n--) out.push(variety);
  }
  return out;
}

const isSource = (v: Variety): boolean => CATALOGUE[v].emits !== undefined;

/**
 * The cells strictly between `from` and the Heart on the shortest chain that
 * could carry qi once every free cell on it is filled (BFS through occupied
 * and free cells, neighbours in DIRECTIONS order, like the router), or null
 * when no such chain exists.
 */
function cellsBetween(state: GameState, from: Hex): Hex[] | null {
  const passable = (c: Hex) => !!state.hive.contents[keyOf(c)] || isFree(state.hive, c);
  // Strictly between, nearest the Heart first.
  return shortestChain(from, HEART, passable)?.slice(1, -1).reverse() ?? null;
}

/**
 * Places every glyph the allowance still has room for, only through `apply`.
 * Each source goes on the free open cell farthest from the Heart that still
 * gets a route once the empty cells between are filled with the glyphs left
 * over; those cells are then filled (nearest the Heart first, non-sources
 * before sources). Any glyph still unplaced goes on the free cell nearest the
 * Heart.
 */
function placeAllAllowance(state: GameState, at: number): GameState {
  let s = state;
  const put = (variety: Variety, cell: Hex) => (s = apply(s, { type: 'place', variety, cell, at }));
  // Non-sources first, so they are taken before sources to fill the cells between.
  const take = (pool: Variety[]) => pool.sort((a, b) => Number(isSource(a)) - Number(isSource(b))).shift()!;

  for (;;) {
    const pool = unplaced(s);
    const source = pool.find(isSource);
    if (!source) break;
    pool.splice(pool.indexOf(source), 1);
    const farthestFirst = cellsWithin(HIVE_RADIUS)
      .filter((c) => isFree(s.hive, c))
      .sort((a, b) => ring(b) - ring(a));
    const choice = farthestFirst
      .map((cell) => ({ cell, empty: cellsBetween(s, cell)?.filter((c) => isFree(s.hive, c)) }))
      .find(({ empty }) => empty !== undefined && empty.length <= pool.length);
    if (!choice) break;
    put(source, choice.cell);
    for (const c of choice.empty!) put(take(pool), c);
  }

  for (const variety of unplaced(s)) {
    const cell = cellsWithin(HIVE_RADIUS).find((c) => isFree(s.hive, c));
    if (!cell) break;
    put(variety, cell);
  }
  return s;
}

/**
 * The baseline greedy tending strategy (spec 01). A move is a no-op until the
 * chunk that builds what it acts on (purchases, conquest).
 */
const baselineStrategies: Strategy[] = [
  { id: 'buy-cheapest-affordable', tend: (s) => s },
  { id: 'place-all-allowance', tend: placeAllAllowance },
  { id: 'target-nearest-conquerable-qliphah', tend: (s) => s },
];

export const MILESTONES: readonly Milestone[] = [...foundationMilestones, ...cadenceMilestones];
export const STRATEGIES: readonly Strategy[] = [...baselineStrategies];
