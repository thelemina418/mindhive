/**
 * The plain player (#55, ADR 0005): the binding player, whose pace each
 * ring's resistance is derived from. It follows the Goal, places each glyph
 * by one rule, buys the cheapest sign and never searches layouts.
 */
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
  canSwarm,
  divertedInto,
  type GameState,
  type Hex,
} from '../engine/engine';
import { gt, gte, mul } from '../engine/num';
import { arcOf } from '../engine/arc';
import { activePaths } from '../engine/paths';
import { FOCUS_SECONDS, type Player } from './run';
import {
  buyCheapestAffordable,
  freeCells,
  goalSanctum,
  isSource,
  put,
  resistanceLeft,
  sameCell,
  swarmOnStall,
  applyQueenCheapest,
  foundTheHive,
  targetGoalSanctumFirst,
  unplaced,
} from './moves';
import { buildMeeting } from './meeting';
import { attuneSaturn, buyDecansCheapest, placeKronos } from './citrinitas';
import { attuneMarsJupiter, buildSpiritRoute, setAutoSwarmToLastSwarm } from './rubedo';

/**
 * The steps from `cell` to the Heart along the shortest chain of occupied
 * cells, the route a glyph placed there would take, or null when no such
 * chain joins it to the Heart.
 */
function chainSteps(state: GameState, cell: Hex): number | null {
  const chain = shortestChain(cell, HEART, (c) => !!state.hive.contents[keyOf(c)]);
  return chain ? chain.length - 1 : null;
}

/** The touching pairs on the hive's lit paths (spec 15): each lit path's links, summed. */
const touchingPairs = (state: GameState): number => activePaths(state.hive, arcOf(state)).reduce((n, p) => n + p.links.length, 0);

/**
 * Places every glyph and sigil the allowance has room for, only through
 * `apply`, each on a free cell joined to the Heart: sources first, each on
 * the joined free cell with the longest chain, extending that route, the one
 * adding the most touching pairs on a tie (spec 15); then the rest, each on
 * the joined free cell nearest the Heart, the one adding the most touching
 * pairs on a tie. `cellsWithin` order breaks the ties left. A piece with no joined free cell stays unplaced. An
 * empty hive, the opening one or one a swarm founds, is laid out as the
 * tutorial shows: one non-source first, Luna on A beside the Heart, then
 * Sol on B behind it, and the rest as above.
 */
function placeOnJoinedCells(state: GameState, at: number): GameState {
  let s = state;
  const empty = Object.keys(s.hive.contents).length === 0;
  const pieces = unplaced(s).sort((a, b) => Number(isSource(b)) - Number(isSource(a)));
  const first = pieces.findIndex((p) => !isSource(p));
  if (empty && first >= 0) pieces.unshift(...pieces.splice(first, 1));
  for (const piece of pieces) {
    const joined = freeCells(s)
      .map((cell) => ({ cell, steps: chainSteps(s, cell) }))
      .filter((j): j is { cell: Hex; steps: number } => j.steps !== null);
    if (joined.length === 0) continue;
    // The rule's own measure first: longest chain for a source, nearest ring for the rest.
    const measure = (j: { cell: Hex; steps: number }) => (isSource(piece) ? -j.steps : ring(j.cell));
    const best = Math.min(...joined.map(measure));
    // Touching pairs break the tie; strictly more replaces, so the ties left keep cellsWithin order.
    const pick = joined
      .filter((j) => measure(j) === best)
      .map((j) => ({ ...j, pairs: touchingPairs(put(s, piece, j.cell, at)) }))
      .reduce((a, b) => (b.pairs > a.pairs ? b : a));
    s = put(s, piece, pick.cell, at);
  }
  return s;
}

/** The number of steps between two cells. */
const distance = (a: Hex, b: Hex): number => ring({ q: a.q - b.q, r: a.r - b.r });

/** Whether something diverts qi into `cell`, were it the target. */
const divertsInto = (state: GameState, cell: Hex): boolean => gt(divertedInto(state, cell), 0);

/** `state` with `cell` targeted, through `apply`, when that diverts qi into it; else null. */
function divertingTarget(state: GameState, cell: Hex, at: number): GameState | null {
  const trial = apply(state, { type: 'target', cell, at });
  return divertsInto(trial, cell) ? trial : null;
}

/**
 * The plain player's one rearrangement, for a qliphah nothing diverts into:
 * one Sol brought beside `cell` through `apply`, then `cell` targeted. For
 * each open cell beside `cell`, in DIRECTIONS order, and each Sol not on it,
 * nearest that cell first (`cellsWithin` order on a tie), the Sol is swapped
 * with what is there (a Luna with no qi behind it, say), or moved there when
 * it is free. The first that diverts into `cell` is kept; null when none
 * does. One swap or move, with no comparison of layouts.
 */
export function withSolBeside(state: GameState, cell: Hex, at: number): GameState | null {
  const sols = cellsWithin(HIVE_RADIUS).filter((c) => {
    const content = state.hive.contents[keyOf(c)];
    return content?.kind === 'glyph' && content.variety === 'Sol';
  });
  for (const beside of neighbours(cell)) {
    if (state.hive.cells[keyOf(beside)]?.kind !== 'open') continue;
    // Array.sort is stable, so Sols equally near keep cellsWithin order.
    const near = sols.filter((c) => !sameCell(c, beside)).sort((a, b) => distance(a, beside) - distance(b, beside));
    for (const sol of near) {
      const moved = state.hive.contents[keyOf(beside)]
        ? apply(state, { type: 'swap', a: sol, b: beside, at })
        : apply(state, { type: 'move', from: sol, to: beside, at });
      const targeted = moved === state ? null : divertingTarget(moved, cell, at);
      if (targeted) return targeted;
    }
  }
  return null;
}

/** `cell` targeted as laid out when something diverts into it, else after the one Sol swap or move; null when neither diverts. */
const asLaidOutOrSolBeside = (state: GameState, cell: Hex, at: number): GameState | null =>
  divertingTarget(state, cell, at) ?? withSolBeside(state, cell, at);

/**
 * Targets through `apply`, following the Goal. The sanctum the Goal names
 * comes first once it can be targeted (`targetGoalSanctumFirst`), as laid
 * out or after the one Sol swap or move. Otherwise a target something
 * diverts into is kept. Else the qliphoth it may target are ordered nearest
 * ring first, nearest that sanctum, least resistance left, `cellsWithin`
 * order, and it targets the first that something diverts into, as laid out
 * or after the Sol swap or move, passing over the rest, the Goal's sanctum
 * among them. With nothing diverting, nothing changes.
 *
 * In a hive that can swarm, a sanctum the coming focus session would not
 * finish is neither put first nor kept (`stallsOn`, #75), whether the Goal
 * names it or the hive targeted it itself after a conquest: a cycle spent on
 * it conquers nothing, and the stall rule then swarms the hive with nearer
 * qliphoth still sealed. It is targeted when its turn comes in the order,
 * after the rings inside it.
 */
function targetTowardGoalSanctum(state: GameState, at: number): GameState {
  const layoutFor = (s: GameState, cell: Hex) => asLaidOutOrSolBeside(s, cell, at);
  const sanctum = goalSanctum(state);
  const goal = targetGoalSanctumFirst(state, layoutFor);
  if (goal && sanctum && !stallsOn(goal, sanctum)) return goal;
  const current = state.hive.target;
  if (current && divertsInto(state, current) && !stallsOn(state, current)) return state;
  const toward = (c: Hex) => (sanctum ? distance(c, sanctum) : 0);
  // Array.sort is stable, so cells equal on every key keep cellsWithin order.
  const wanted = cellsWithin(HIVE_RADIUS)
    .filter((c) => canTarget(state, c))
    .sort((a, b) => ring(a) - ring(b) || toward(a) - toward(b) || resistanceLeft(state, a).cmp(resistanceLeft(state, b)));
  for (const cell of wanted) {
    const targeted = layoutFor(state, cell);
    if (targeted) return targeted;
  }
  return state;
}

/** Whether one focus session's diversion into `cell`, at the rate `state` is laid out for, covers the resistance it has left. */
const fallsThisSession = (state: GameState, cell: Hex): boolean =>
  gte(mul(divertedInto(state, cell), FOCUS_SECONDS), resistanceLeft(state, cell));

/**
 * Whether targeting `cell` would stall the hive into a swarm (#75): a sanctum
 * the coming focus session would not finish, in a hive that can swarm. An
 * ordinary qliphah never counts, and no cell does in a hive that cannot swarm.
 */
function stallsOn(state: GameState, cell: Hex): boolean {
  const at = state.hive.cells[keyOf(cell)];
  return canSwarm(state) && at?.kind === 'sealed' && at.sanctum !== null && !fallsThisSession(state, cell);
}

/**
 * The plain player’s tending, in order: swarm on a stall (in Rubedo, only a
 * whole cycle with nothing conquered, #63), buy
 * Queen levels in the bivouac and found the hive, buy signs, then decans, keep auto-swarm at the last swarm's
 * jelly (Rubedo, #62), attune habits to ♄, then to ♂ and ♃ (Rubedo), place
 * the allowance, place Kronos, build a meeting beside the Abyss (Citrinitas,
 * #30), build the Spirit route into the Heart (Rubedo), then target.
 */
export const PLAIN: Player = [
  { id: 'swarm-on-stall', tend: swarmOnStall },
  { id: 'buy-queen-cheapest', tend: applyQueenCheapest },
  { id: 'found-the-hive', tend: foundTheHive },
  { id: 'buy-cheapest-affordable', tend: buyCheapestAffordable },
  { id: 'buy-decans-cheapest', tend: buyDecansCheapest },
  { id: 'set-auto-swarm', tend: setAutoSwarmToLastSwarm },
  { id: 'attune-saturn', tend: attuneSaturn },
  { id: 'attune-mars-jupiter', tend: attuneMarsJupiter },
  { id: 'place-on-joined-cells', tend: placeOnJoinedCells },
  { id: 'place-kronos', tend: placeKronos },
  { id: 'build-meeting', tend: buildMeeting(placeOnJoinedCells) },
  { id: 'build-spirit-route', tend: buildSpiritRoute(placeOnJoinedCells) },
  { id: 'target-toward-goal-sanctum', tend: targetTowardGoalSanctum },
];
