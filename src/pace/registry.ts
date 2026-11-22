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
  remainingSigils,
  ring,
  shortestChain,
  signAffordable,
  signOpen,
  signCost,
  SIGNS,
  VARIETIES,
  type GameState,
  type Hex,
  type Planet,
  type SigilKind,
  type Sign,
  type Variety,
} from '../engine/engine';
import { add, gt, gte, ZERO, type Num } from '../engine/num';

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
    for (let n = remainingSigils(state, sigil); n > 0; n--) out.push(sigil);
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
 * Targets a qliphah when none is targeted, only through `apply`. For each
 * qliphah the player may target it finds the layout that diverts most into it
 * (in flow): as laid out, or after any single swap or move of a placed glyph
 * or sigil (the first on a tie, the layout as it stands first). Of the
 * qliphoth on the nearest ring that some layout diverts into, it targets the
 * one it would conquer soonest (resistance left ÷ that diversion), keeping
 * that layout. On a tie a sanctum comes before an ordinary qliphah, then the
 * least resistance left, then `cellsWithin` order. With nothing diverting,
 * nothing changes.
 *
 * Soonest, not sanctum first: on ring 2 an ordinary qliphah beside the strong
 * Sol chain falls far sooner than a sanctum with one weak glyph beside it, and
 * conquering it lengthens routes (spec 05's pace run, #53).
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
  /** The targeted layout diverting most into `cell`, or null when none diverts any. */
  const bestFor = (cell: Hex): GameState | null => {
    let best: GameState | null = null;
    for (const layout of [state, ...rearrangements(state, at)]) {
      // A refused target (a move that unborders it) diverts nothing, so is never kept.
      const trial = apply(layout, { type: 'target', cell, at });
      if (gt(divertedInto(trial, cell), best ? divertedInto(best, cell) : 0)) best = trial;
    }
    return best;
  };
  // Array.sort is stable, so cells equal on every key keep cellsWithin order.
  const options = cellsWithin(HIVE_RADIUS)
    .filter((c) => canTarget(state, c))
    .sort((a, b) => ring(a) - ring(b) || Number(sanctum(b)) - Number(sanctum(a)) || left(a).cmp(left(b)))
    .map((cell) => ({ cell, layout: bestFor(cell) }))
    .filter((o): o is { cell: Hex; layout: GameState } => o.layout !== null);
  if (options.length === 0) return state;
  const soonest = (o: { cell: Hex; layout: GameState }) => left(o.cell).div(divertedInto(o.layout, o.cell));
  // Strictly sooner replaces, so ties keep the sorted order.
  return options
    .filter((o) => ring(o.cell) === ring(options[0]!.cell))
    .reduce((a, b) => (soonest(b).lt(soonest(a)) ? b : a)).layout;
}

/**
 * The open signs, cheapest next level first (zodiac order on a tie, as
 * Array.sort is stable), each with that cost; a sign with no cost is left out.
 */
function cheapestOpenSigns(state: GameState): { sign: Sign; cost: Num }[] {
  return SIGNS.filter((s) => signOpen(state, s.name))
    .map((s) => ({ sign: s.name, cost: signCost(state, s.name) }))
    .filter((c): c is { sign: Sign; cost: Num } => c.cost !== null)
    .sort((a, b) => a.cost.cmp(b.cost));
}

/**
 * Spends honey on the zodiac, only through `apply`: while any open sign is
 * affordable, buys one level of the one whose next level costs least, zodiac
 * order on a tie.
 */
function buyCheapestAffordable(state: GameState, at: number): GameState {
  let s = state;
  for (;;) {
    const cheapest = cheapestOpenSigns(s)[0];
    if (!cheapest || !signAffordable(s, cheapest.sign)) return s;
    const next = apply(s, { type: 'buySign', sign: cheapest.sign, max: false, at });
    // Refused (outside tending, or an honesty report owed): nothing more to buy now.
    if (next === s) return s;
    s = next;
  }
}

/**
 * The honey the last whole cycle made, its flow session's and its breather's,
 * or null before a cycle has ended with its breather.
 */
function lastCycleHoney(state: GameState): Num | null {
  const [session, breather] = state.history.slice(-2);
  if (session?.kind !== 'session' || breather?.kind !== 'breather') return null;
  return add(session.honey, breather.honey);
}

/**
 * Chunk 05: the zodiac (05-zodiac.md). Zodiac outpaces production is the
 * first tending where, once the player has bought all it can, the cheapest
 * open sign's next level costs more than the last cycle made: one cycle no
 * longer pays for a level. It is checked on a state with a whole cycle just
 * ended and no sign affordable, which is the same before and after the buy
 * move (nothing would be bought), so the check after the breather and the one
 * after tending agree. The runner tends only between sessions, so Leo bought
 * is first seen at the tending after session 1; its target names that, with
 * the map's ≤25 min of flow beside it.
 */
const zodiacMilestones: Milestone[] = [
  { id: 'leo-bought', label: 'Leo bought', target: 'tending after session 1 (map: ≤25 min)', reached: (s) => (s.zodiac.Leo ?? 0) > 0 },
  {
    id: 'zodiac-outpaces-production',
    label: 'Zodiac outpaces production',
    target: '~6h',
    reached: (s) => {
      const made = lastCycleHoney(s);
      const cheapest = cheapestOpenSigns(s)[0];
      return made !== null && cheapest !== undefined && !gte(s.honey, cheapest.cost) && gt(cheapest.cost, made);
    },
  },
];

/**
 * The baseline greedy tending strategy (spec 01), in order: buy signs, place
 * the allowance, then target.
 */
const baselineStrategies: Strategy[] = [
  { id: 'buy-cheapest-affordable', tend: buyCheapestAffordable },
  { id: 'place-all-allowance', tend: placeAllAllowance },
  { id: 'target-nearest-conquerable-qliphah', tend: targetNearestConquerable },
];

export const MILESTONES: readonly Milestone[] = [
  ...foundationMilestones,
  ...cadenceMilestones,
  ...conquestMilestones,
  ...zodiacMilestones,
];
export const STRATEGIES: readonly Strategy[] = [...baselineStrategies];
