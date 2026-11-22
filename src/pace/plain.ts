/**
 * The plain player (#55, ADR 0005): the binding player, whose pace each
 * ring's resistance is derived from. It follows the Goal, places each glyph
 * by one rule, buys the cheapest sign and never searches layouts.
 */
import type { Strategy } from './run';
import {
  apply,
  canTarget,
  cellsWithin,
  HEART,
  HIVE_RADIUS,
  keyOf,
  neighbours,
  ring,
  shortestChain,
  type GameState,
  type Hex,
} from '../engine/engine';
import { gt } from '../engine/num';
import { buyCheapestAffordable, divertedInto, freeCells, goalSanctum, isSource, put, resistanceLeft, unplaced } from './moves';

/**
 * The steps from `cell` to the Heart along the shortest chain of occupied
 * cells, the route a glyph placed there would take, or null when no such
 * chain joins it to the Heart.
 */
function chainSteps(state: GameState, cell: Hex): number | null {
  const chain = shortestChain(cell, HEART, (c) => !!state.hive.contents[keyOf(c)]);
  return chain ? chain.length - 1 : null;
}

/**
 * Places every glyph and sigil the allowance has room for, only through
 * `apply`, each on a free cell joined to the Heart: non-sources first, each
 * on the joined free cell nearest the Heart; then sources, each on the joined
 * free cell with the longest chain. `cellsWithin` order breaks ties. A piece
 * with no joined free cell stays unplaced. In the empty opening hive this is
 * the tutorial's layout: Luna on A, beside the Heart, then Sol on B behind it.
 */
function placeOnJoinedCells(state: GameState, at: number): GameState {
  let s = state;
  const pieces = unplaced(s).sort((a, b) => Number(isSource(a)) - Number(isSource(b)));
  for (const piece of pieces) {
    const joined = freeCells(s)
      .map((cell) => ({ cell, steps: chainSteps(s, cell) }))
      .filter((j): j is { cell: Hex; steps: number } => j.steps !== null);
    if (joined.length === 0) continue;
    // Strictly better replaces, so ties keep cellsWithin order.
    const pick = isSource(piece)
      ? joined.reduce((a, b) => (b.steps > a.steps ? b : a))
      : joined.reduce((a, b) => (ring(b.cell) < ring(a.cell) ? b : a));
    s = put(s, piece, pick.cell, at);
  }
  return s;
}

/** The number of steps between two cells. */
const distance = (a: Hex, b: Hex): number => ring({ q: a.q - b.q, r: a.r - b.r });

const same = (a: Hex, b: Hex): boolean => keyOf(a) === keyOf(b);

/** `state` with `cell` targeted, through `apply`, when that diverts qi into it; else null. */
function divertingTarget(state: GameState, cell: Hex, at: number): GameState | null {
  const trial = apply(state, { type: 'target', cell, at });
  return gt(divertedInto(trial, cell), 0) ? trial : null;
}

/**
 * The plain player's one rearrangement: the Sol nearest `cell` moved, through
 * `apply`, onto the free open cell beside `cell` nearest the Heart, then
 * `cell` targeted, when that diverts qi into it; else null. One move, with no
 * comparison of layouts. `cellsWithin` order breaks ties.
 */
function withSolBeside(state: GameState, cell: Hex, at: number): GameState | null {
  const sols = cellsWithin(HIVE_RADIUS).filter((c) => {
    const content = state.hive.contents[keyOf(c)];
    return content?.kind === 'glyph' && content.variety === 'Sol';
  });
  const beside = freeCells(state).filter((c) => neighbours(cell).some((n) => same(n, c)));
  if (sols.length === 0 || beside.length === 0) return null;
  const sol = sols.reduce((a, b) => (distance(b, cell) < distance(a, cell) ? b : a));
  const to = beside.reduce((a, b) => (ring(b) < ring(a) ? b : a));
  const moved = apply(state, { type: 'move', from: sol, to, at });
  return moved === state ? null : divertingTarget(moved, cell, at);
}

/**
 * Targets through `apply`, following the Goal. Once the sanctum the Goal
 * names can be targeted, it is the target, whatever else is targeted and
 * even when nothing diverts into it; then, while nothing does, the one Sol
 * move is tried for it each tending. Until then a target already set is kept;
 * with none, the qliphoth it may target are ordered nearest ring first,
 * nearest that sanctum, least resistance left, `cellsWithin` order, and it
 * targets the first that something diverts into as laid out, passing over the
 * rest. When nothing diverts into the first, it tries the Sol move for it
 * before passing over. With nothing diverting, nothing changes.
 */
function targetTowardGoalSanctum(state: GameState, at: number): GameState {
  const sanctum = goalSanctum(state);
  if (sanctum && canTarget(state, sanctum)) {
    const targeted = apply(state, { type: 'target', cell: sanctum, at });
    if (gt(divertedInto(targeted, sanctum), 0)) return targeted;
    return withSolBeside(targeted, sanctum, at) ?? targeted;
  }
  if (state.hive.target) return state;
  const toward = (c: Hex) => (sanctum ? distance(c, sanctum) : 0);
  // Array.sort is stable, so cells equal on every key keep cellsWithin order.
  const wanted = cellsWithin(HIVE_RADIUS)
    .filter((c) => canTarget(state, c))
    .sort((a, b) => ring(a) - ring(b) || toward(a) - toward(b) || resistanceLeft(state, a).cmp(resistanceLeft(state, b)));
  for (const [i, cell] of wanted.entries()) {
    const targeted = divertingTarget(state, cell, at) ?? (i === 0 ? withSolBeside(state, cell, at) : null);
    if (targeted) return targeted;
  }
  return state;
}

/** The plain player's tending, in order: buy signs, place the allowance, then target. */
export const PLAIN: readonly Strategy[] = [
  { id: 'buy-cheapest-affordable', tend: buyCheapestAffordable },
  { id: 'place-on-joined-cells', tend: placeOnJoinedCells },
  { id: 'target-toward-goal-sanctum', tend: targetTowardGoalSanctum },
];
