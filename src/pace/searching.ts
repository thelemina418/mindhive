/**
 * The searching player (#55, ADR 0005): the guard that checks the pace
 * targets do not arrive early. It searches single swaps and moves for the
 * layout that diverts most, but follows the Goal.
 */
import type { Player } from './run';
import {
  apply,
  canTarget,
  cellsWithin,
  HEART,
  HIVE_RADIUS,
  inRubedo,
  isFree,
  keyOf,
  ring,
  shortestChain,
  divertedInto,
  type GameState,
  type Hex,
} from '../engine/engine';
import { gt, type Num } from '../engine/num';
import {
  buyCheapestAffordable,
  freeCells,
  isSource,
  put,
  resistanceLeft,
  swarmOnStall,
  applyQueenCheapest,
  foundTheHive,
  targetGoalSanctumFirst,
  unplaced,
  type Piece,
} from './moves';
import { buildMeeting } from './meeting';
import { withSolBeside } from './plain';
import { attuneSaturn, buyDecansCheapest, placeKronos } from './citrinitas';
import { attuneMarsJupiter, buildSpiritRoute, setAutoSwarmToLastSwarm } from './rubedo';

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
  // Non-sources first, so they are taken before sources to fill the cells between.
  const take = (pool: Piece[]) => pool.sort((a, b) => Number(isSource(a)) - Number(isSource(b))).shift()!;

  for (;;) {
    const pool = unplaced(s);
    const source = pool.find(isSource);
    if (!source) break;
    pool.splice(pool.indexOf(source), 1);
    const farthestFirst = freeCells(s).sort((a, b) => ring(b) - ring(a));
    const choice = farthestFirst
      .map((cell) => ({ cell, empty: cellsBetween(s, cell)?.filter((c) => isFree(s.hive, c)) }))
      .find(({ empty }) => empty !== undefined && empty.length <= pool.length);
    if (!choice) break;
    s = put(s, source, choice.cell, at);
    for (const c of choice.empty!) s = put(s, take(pool), c, at);
  }

  for (const piece of unplaced(s)) {
    const cell = freeCells(s)[0];
    if (!cell) break;
    s = put(s, piece, cell, at);
  }
  return s;
}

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

/** The targeted layout, as laid out or one swap or move away, diverting most into `cell` (the first on a tie), or null when none diverts any. */
function bestLayoutFor(state: GameState, cell: Hex, at: number): GameState | null {
  let best: GameState | null = null;
  for (const layout of [state, ...rearrangements(state, at)]) {
    // A refused target (a move that unborders it) diverts nothing, so is never kept.
    const trial = apply(layout, { type: 'target', cell, at });
    if (gt(divertedInto(trial, cell), best ? divertedInto(best, cell) : 0)) best = trial;
  }
  return best;
}

/**
 * Past the Abyss the searching player stops searching (#30, so a long run
 * stays tractable): it targets the first qliphah, nearest ring first, then
 * `cellsWithin` order, that something diverts into as laid out. With none, it
 * makes the plain player's one rearrangement (`withSolBeside`), in the same
 * order (#63): in Rubedo no stall swarms the hive, so without it a hive whose
 * glyphs border no sealed cell waits for ever (both players' rules, ADR
 * 0005, and the searching player is never weaker than the plain one). With
 * neither, nothing changes.
 */
function nearestAsLaidOut(state: GameState, at: number): GameState {
  const wanted = cellsWithin(HIVE_RADIUS).filter((c) => canTarget(state, c)).sort((a, b) => ring(a) - ring(b));
  for (const cell of wanted) {
    const trial = apply(state, { type: 'target', cell, at });
    if (gt(divertedInto(trial, cell), 0)) return trial;
  }
  for (const cell of wanted) {
    const moved = withSolBeside(state, cell, at);
    if (moved) return moved;
  }
  return state;
}

/**
 * Targets through `apply`, following the Goal. Whenever some layout diverts
 * into the sanctum the Goal names, that sanctum is the target, replacing any
 * other (`targetGoalSanctumFirst`), with the layout (as laid out, or after
 * any single swap or move of a placed glyph or sigil) that diverts most into
 * it. Otherwise a target
 * already set is kept; with none, for each qliphah the player may target it
 * finds that best layout, and of the qliphoth on the nearest ring that some
 * layout diverts into it targets the one it would conquer soonest
 * (resistance left ÷ that diversion), keeping that layout. On a tie the least
 * resistance left comes first, then `cellsWithin` order. With nothing
 * diverting, nothing changes. Rings are searched nearest first, stopping at
 * the first some layout diverts into; once the Abyss is crossed it no longer
 * searches (`nearestAsLaidOut`).
 *
 * Soonest on the way: on ring 2 an ordinary qliphah beside the strong Sol
 * chain falls far sooner than one beside a weak glyph, and conquering it
 * lengthens routes (spec 05's pace run, #53). But the Goal comes first: the
 * player #53 tuned against took ring-2 cells soonest-first and left sanctums
 * until last, which no person following the Goal does (#55).
 */
function targetGoalFirstSoonestOnTheWay(state: GameState, at: number): GameState {
  const goal = targetGoalSanctumFirst(state, (s, cell) => bestLayoutFor(s, cell, at));
  if (goal) return goal;
  if (state.hive.target) return state;
  if (inRubedo(state)) return nearestAsLaidOut(state, at);
  const left = (c: Hex): Num => resistanceLeft(state, c);
  // Array.sort is stable, so cells equal on every key keep cellsWithin order.
  const wanted = cellsWithin(HIVE_RADIUS)
    .filter((c) => canTarget(state, c))
    .sort((a, b) => ring(a) - ring(b) || left(a).cmp(left(b)));
  // Ring by ring, nearest first, so the search stops at the nearest ring some layout diverts into (#30: radius-4 hives).
  for (const r of [...new Set(wanted.map(ring))]) {
    const options = wanted
      .filter((c) => ring(c) === r)
      .map((cell) => ({ cell, layout: bestLayoutFor(state, cell, at) }))
      .filter((o): o is { cell: Hex; layout: GameState } => o.layout !== null);
    if (options.length === 0) continue;
    const soonest = (o: { cell: Hex; layout: GameState }) => left(o.cell).div(divertedInto(o.layout, o.cell));
    // Strictly sooner replaces, so ties keep the sorted order.
    return options.reduce((a, b) => (soonest(b).lt(soonest(a)) ? b : a)).layout;
  }
  return state;
}

/**
 * The searching player’s tending, in order: swarm on a stall (in Rubedo,
 * only a whole cycle with nothing conquered, #63), buy Queen levels in the bivouac and found the hive, buy signs, then decans, keep auto-swarm at the
 * last swarm's jelly, attune habits to ♄, ♂ and ♃, place the allowance,
 * place Kronos, build a meeting beside the Abyss and the Spirit route into
 * the Heart (the plain player's Citrinitas and Rubedo rules, #30, #62), then target.
 */
export const SEARCHING: Player = [
  { id: 'swarm-on-stall', tend: swarmOnStall },
  { id: 'buy-queen-cheapest', tend: applyQueenCheapest },
  { id: 'found-the-hive', tend: foundTheHive },
  { id: 'buy-cheapest-affordable', tend: buyCheapestAffordable },
  { id: 'buy-decans-cheapest', tend: buyDecansCheapest },
  { id: 'set-auto-swarm', tend: setAutoSwarmToLastSwarm },
  { id: 'attune-saturn', tend: attuneSaturn },
  { id: 'attune-mars-jupiter', tend: attuneMarsJupiter },
  { id: 'place-all-allowance', tend: placeAllAllowance },
  { id: 'place-kronos', tend: placeKronos },
  { id: 'build-meeting', tend: buildMeeting(placeAllAllowance) },
  { id: 'build-spirit-route', tend: buildSpiritRoute(placeAllAllowance) },
  { id: 'target-goal-sanctum-first', tend: targetGoalFirstSoonestOnTheWay },
];
