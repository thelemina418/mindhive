import type { Milestone, Strategy } from './run';
import {
  allowedPlanets,
  apply,
  canTarget,
  hiveRates,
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
  placedSigils,
  sigilAllowance,
  type Planet,
  type SigilKind,
  type Variety,
} from '../engine/engine';
import { gt, ZERO, type Num } from '../engine/num';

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

/**
 * Chunk 04: conquest (04-conquest.md). First conquest is any qliphah
 * conquered; a sanctum's milestone is its planet unsealed.
 */
const conquestMilestones: Milestone[] = [
  { id: 'first-conquest', label: 'First conquest', target: '≤1h', reached: (s) => s.hive.conquered.length > 0 },
  { id: 'unseal-mercury', label: '☿ unsealed', target: '3–5h', reached: (s) => s.unsealed.includes('Mercury') },
  { id: 'unseal-venus', label: '♀ unsealed', target: '6–9h', reached: (s) => s.unsealed.includes('Venus') },
];

/** A glyph variety, or a sigil kind (a Conduit). */
type Piece = Variety | SigilKind;

const isSigil = (p: Piece): p is SigilKind => p === 'Conduit';

/** What the allowance still has room for: one entry per unplaced glyph, then per unplaced sigil. */
function unplaced(state: GameState): Piece[] {
  const out: Piece[] = [];
  for (const planet of allowedPlanets(state)) {
    const variety = VARIETIES[planet]?.[0];
    if (variety) for (let n = remaining(state, planet); n > 0; n--) out.push(variety);
  }
  for (const sigil of Object.keys(state.hive.allowance.sigils) as SigilKind[]) {
    for (let n = sigilAllowance(state.hive, sigil) - placedSigils(state.hive, sigil); n > 0; n--) out.push(sigil);
  }
  return out;
}

/** Sigils carry qi but emit none, so they fill a route's gaps like a non-source glyph. */
const isSource = (p: Piece): boolean => !isSigil(p) && CATALOGUE[p].emits !== undefined;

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
 * Places every glyph and sigil the allowance still has room for, only through `apply`.
 * Each source goes on the free open cell farthest from the Heart that still
 * gets a route once the empty cells between are filled with the glyphs and Conduits left
 * over; those cells are then filled (nearest the Heart first, non-sources
 * before sources). Any glyph still unplaced goes on the free cell nearest the
 * Heart.
 */
function placeAllAllowance(state: GameState, at: number): GameState {
  let s = state;
  const put = (piece: Piece, cell: Hex) =>
    (s = apply(s, isSigil(piece) ? { type: 'placeSigil', sigil: piece, cell, at } : { type: 'place', variety: piece, cell, at }));
  // Non-sources first, so they are taken before sources to fill the cells between.
  const take = (pool: Piece[]) => pool.sort((a, b) => Number(isSource(a)) - Number(isSource(b))).shift()!;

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

  for (const piece of unplaced(s)) {
    const cell = cellsWithin(HIVE_RADIUS).find((c) => isFree(s.hive, c));
    if (!cell) break;
    put(piece, cell);
  }
  return s;
}

/** The qi/s the hive diverts into `cell` in flow, were it the target. */
const divertedInto = (state: GameState, cell: Hex): Num => hiveRates(state, 'flow').diversion[keyOf(cell)] ?? ZERO;

/**
 * The layouts one step from `state`, only through `apply`: each placed glyph
 * or sigil swapped with another, or moved to a free cell, in `cellsWithin`
 * order. Each differs from `state`.
 */
function rearrangements(state: GameState, at: number): GameState[] {
  const cells = cellsWithin(HIVE_RADIUS);
  const occupied = cells.filter((c) => state.hive.contents[keyOf(c)]);
  const free = cells.filter((c) => isFree(state.hive, c));
  const out: GameState[] = [];
  occupied.forEach((a, i) => {
    for (const b of occupied.slice(i + 1)) out.push(apply(state, { type: 'swap', a, b, at }));
    for (const to of free) out.push(apply(state, { type: 'move', from: a, to, at }));
  });
  return out.filter((s) => s !== state);
}

/**
 * Targets a qliphah when none is targeted, only through `apply`. It tries each
 * qliphah the player may target, nearest ring first, a sanctum before an
 * ordinary qliphah on the same ring, then the least resistance left, then
 * `cellsWithin` order, and keeps the first whose trial diversion (in flow)
 * is above zero. When nothing would divert into a candidate as laid out, it
 * tries every single swap or move of a placed glyph or sigil before going on
 * to the next candidate, and keeps the one that diverts most into it (the
 * first on a tie), so glyphs come to border a near target rather than the
 * player reaching past it. With no candidate diverting either way, nothing
 * changes.
 */
function targetNearestConquerable(state: GameState, at: number): GameState {
  if (state.hive.target) return state;
  const left = (c: Hex): Num => {
    const cell = state.hive.cells[keyOf(c)];
    const resistance = cell?.kind === 'sealed' ? cell.resistance : ZERO;
    return resistance.sub(state.absorbed[keyOf(c)] ?? ZERO);
  };
  const sanctum = (c: Hex) => {
    const cell = state.hive.cells[keyOf(c)];
    return cell?.kind === 'sealed' && cell.sanctum !== null;
  };
  // Array.sort is stable, so cells equal on every key keep cellsWithin order.
  const candidates = cellsWithin(HIVE_RADIUS)
    .filter((c) => canTarget(state, c))
    .sort((a, b) => ring(a) - ring(b) || Number(sanctum(b)) - Number(sanctum(a)) || left(a).cmp(left(b)));
  for (const cell of candidates) {
    const trial = apply(state, { type: 'target', cell, at });
    if (gt(divertedInto(trial, cell), 0)) return trial;
    let best: GameState | null = null;
    for (const layout of rearrangements(state, at)) {
      // A move may border a new qliphah but never unborders one, so the target stays legal.
      const trial = apply(layout, { type: 'target', cell, at });
      if (gt(divertedInto(trial, cell), best ? divertedInto(best, cell) : 0)) best = trial;
    }
    if (best) return best;
  }
  return state;
}

/**
 * The baseline greedy tending strategy (spec 01). A move is a no-op until the
 * chunk that builds what it acts on (purchases, conquest).
 */
const baselineStrategies: Strategy[] = [
  { id: 'buy-cheapest-affordable', tend: (s) => s },
  { id: 'place-all-allowance', tend: placeAllAllowance },
  { id: 'target-nearest-conquerable-qliphah', tend: targetNearestConquerable },
];

export const MILESTONES: readonly Milestone[] = [...foundationMilestones, ...cadenceMilestones, ...conquestMilestones];
export const STRATEGIES: readonly Strategy[] = [...baselineStrategies];
