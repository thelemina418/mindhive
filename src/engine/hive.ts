/**
 * The hive's bees at work (spec 02, The simulation and Posts): how many bees
 * the brood makes, their castes, where the workers are posted and the honey
 * they make. Pure.
 */
import { D, mul, type Num } from './num';
import { depthOf, HEART, neighbours, type Cell } from './map';
import { shellOf, type Shell } from './shells';
import { byKey, heldRecovery, hiveFront, hiveFrontOf, hiveRecovery, judge, shellRecovery, strikesBy, type Judgement } from './front';
import { strengthFactor, strikePerSoldier } from './strength';
import { quickening } from './queen';
import { TUNING } from './tuning';
import { vowBrood, vowsNow } from './vows';
import type { Buildings, GameState, Queen, Strength, VowId } from './state';

/** The hive's bees: the whole bees of the brood, and its castes. */
export interface Bees {
  readonly total: number;
  readonly workers: number;
  readonly soldiers: number;
}

/** Bees posted on one cell: workers harvesting there, soldiers there, and (at the Heart only) workers waiting for a post. */
export interface Post {
  readonly workers: number;
  readonly soldiers: number;
  readonly waiting: number;
}

/** Float error a caste's count forgives: a brood a hair short of a whole bee, by sums of hatches, counts it. */
const SLACK = 1e-6;

/**
 * The castes of a brood with `soldierBrood` of it soldiers (spec 04, Orders):
 * soldiers the floor of the soldier brood, workers the floor of the rest, and
 * the whole bees both. Each caste's brood only grows, so neither count ever
 * falls; their sum may run a bee short of the brood's floor.
 */
export function castes(brood: number, soldierBrood: number): Bees {
  const soldiers = Math.floor(soldierBrood + SLACK);
  const workers = Math.floor(brood - soldierBrood + SLACK);
  return { total: workers + soldiers, workers, soldiers };
}

/**
 * The soldier brood once `hatched` bees join `brood` (spec 04, Orders): the
 * hatching goes to the caste short of `share` until it is reached, then
 * splits at it, so the soldier brood moves toward `share` of the brood
 * without ever losing a bee or taking more than were hatched.
 */
export const hatchSoldiers = (brood: number, soldierBrood: number, hatched: number, share: number): number =>
  Math.min(soldierBrood + hatched, Math.max(soldierBrood, (brood + hatched) * share));

/** The hive's bees now. */
export const bees = (state: GameState): Bees => castes(state.hive.brood, state.hive.soldierBrood);

/** The soldiers' strike per second on each cell they strike now, the hive's stingers included. */
export const strikes = (state: GameState): Record<string, number> =>
  strikesBy(shellOf(state), state.map.cells, bees(state).soldiers, { push: state.orders.push, rally: state.orders.rally, buildings: state.buildings, each: strikePerSoldier(state.strength), wax: wax(state.strength) });

/** The hive's wax factor with `strength`. */
const wax = (strength: Strength): number => strengthFactor(strength, 'wax');

/** A shell cell's recovery per second, under the vows the attempt is bound to (or, in the bivouac, those taken). */
export const shellRecoveryOn = (state: GameState, key: string): number => shellRecovery(shellOf(state), key, vowsNow(state));

/** The hive's recovery per second on its front cell `key` with `strength` (the hive's own unless given): the guard's, × a fort's where one covers it, × the wax. */
export const recoveryOn = (state: GameState, key: string, strength: Strength = state.strength): number =>
  hiveRecovery(bees(state).soldiers, hiveFront(state).length) * heldRecovery(shellOf(state), state.buildings, key, wax(strength));

/** A front shell cell judged as `play` judges it: as the hive's, with its soldiers, forts and wax. */
export const judged = (state: GameState, key: string): Judgement => judge(shellOf(state), state.map.cells, key, bees(state).soldiers, state.buildings, wax(state.strength));

/** A held cell as workers take posts on it: its worth, the yield a worker makes there, and how many workers it takes. */
export interface Worked {
  readonly key: string;
  readonly worth: number;
  readonly cap: number;
}

/**
 * The held cells in the order workers take posts: worth most first, ties by
 * cell key. A comb's cell is worth its yield × `comb.yield` and takes
 * `comb.workers` more than `harvest.perCell` (spec 04, Buildings).
 */
export function harvestOrder(cells: Readonly<Record<string, Cell>>, buildings: Buildings): readonly Worked[] {
  const held: Worked[] = [];
  for (const [key, cell] of Object.entries(cells)) {
    if (cell.side !== 'hive') continue;
    const comb = buildings[key] === 'comb';
    held.push({ key, worth: cell.yield * (comb ? TUNING.comb.yield : 1), cap: TUNING.harvest.perCell + (comb ? TUNING.comb.workers : 0) });
  }
  return held.sort((a, b) => b.worth - a.worth || byKey(a.key, b.key));
}

/** The brood's growth per second: `hatch` plus `perCell` per held cell, × the brood factor of `strength`, × `queen`'s Quickening and × Ascesis's factor among `vows`. */
export const hatchRate = (heldCells: number, strength: Strength, queen: Queen, vows: readonly VowId[]): number =>
  (TUNING.brood.hatch + TUNING.brood.perCell * heldCells) * strengthFactor(strength, 'brood') * quickening(queen) * vowBrood(vows);

/** The honey per second `workers` make posted in `order`: each cell taking at most its cap, each worker `honey` × the cell's worth. */
export function harvestRate(order: readonly Worked[], workers: number): number {
  let left = workers;
  let yields = 0;
  for (const cell of order) {
    if (left <= 0) break;
    const n = Math.min(left, cell.cap);
    yields += n * cell.worth;
    left -= n;
  }
  return yields * TUNING.harvest.honey;
}

/**
 * Soldiers apportioned to `strikes` by share, largest remainder first (ties
 * by the strike's rank), so the counts are whole and sum to `soldiers`.
 */
function apportion(strikes: readonly { key: string; strike: number }[], soldiers: number): number[] {
  const total = strikes.reduce((n, s) => n + s.strike, 0);
  const exact = strikes.map((s) => (soldiers * s.strike) / total);
  const counts = exact.map(Math.floor);
  const left = soldiers - counts.reduce((n, c) => n + c, 0);
  const byRemainder = exact.map((x, i) => ({ i, r: x - counts[i]! })).sort((a, b) => b.r - a.r || a.i - b.i);
  for (let j = 0; j < left; j++) counts[byRemainder[j]!.i]!++;
  return counts;
}

/** Where a striker against `key` stands: the shallowest hive cell beside it, ties by key. A dot never stands on shell ground. */
function strikerPost(shell: Shell, cells: Readonly<Record<string, Cell>>, key: string): string {
  const beside = neighbours(shell, key).filter((k) => cells[k]?.side === 'hive');
  return beside.sort((a, b) => depthOf(a) - depthOf(b) || (a < b ? -1 : 1))[0] ?? HEART;
}

/**
 * Guards: `soldiers` spread evenly over the hive's front cells, by key, the
 * first cells taking one more each while any are left over (at the Heart if
 * the hive has no front).
 */
function guard(shell: Shell, cells: Readonly<Record<string, Cell>>, soldiers: number): [string, number][] {
  if (soldiers <= 0) return [];
  const front = hiveFrontOf(shell, cells);
  if (front.length === 0) return [[HEART, soldiers]];
  const each = Math.floor(soldiers / front.length);
  const extra = soldiers - each * front.length;
  return front.map((key, i): [string, number] => [key, each + (i < extra ? 1 : 0)]).filter(([, n]) => n > 0);
}

/**
 * Each cell's posted bees: workers on held cells, worth most first (ties by
 * key), at most a cell's cap to it, the rest waiting at the Heart; soldiers
 * beside the cells they strike, in proportion to each cell's share; with
 * nothing to strike, every soldier guards the hive's front cells. Cells with
 * no one posted are left out.
 */
export function posts(state: GameState): Readonly<Record<string, Post>> {
  const out: Record<string, Post> = {};
  const post = (key: string): Post => out[key] ?? { workers: 0, soldiers: 0, waiting: 0 };
  const { workers, soldiers } = bees(state);
  let left = workers;
  for (const { key, cap } of harvestOrder(state.map.cells, state.buildings)) {
    if (left <= 0) break;
    const n = Math.min(left, cap);
    out[key] = { ...post(key), workers: n };
    left -= n;
  }
  if (left > 0) out[HEART] = { ...post(HEART), waiting: left };
  const struck = Object.entries(strikes(state)).map(([key, strike]) => ({ key, strike }));
  if (struck.length === 0) {
    guard(shellOf(state), state.map.cells, soldiers).forEach(([at, n]) => (out[at] = { ...post(at), soldiers: n }));
    return out;
  }
  apportion(struck, soldiers).forEach((n, i) => {
    if (n === 0) return;
    const at = strikerPost(shellOf(state), state.map.cells, struck[i]!.key);
    out[at] = { ...post(at), soldiers: post(at).soldiers + n };
  });
  return out;
}

/** The honey per second the hive's posted workers make now. */
export const honeyRate = (state: GameState): Num => D(harvestRate(harvestOrder(state.map.cells, state.buildings), bees(state).workers));

/** The honey per second one cell's posted workers make. */
export function cellHoneyRate(state: GameState, key: string): Num {
  const post = posts(state)[key];
  const worked = harvestOrder(state.map.cells, state.buildings).find((c) => c.key === key);
  return post && worked ? mul(post.workers * worked.worth, TUNING.harvest.honey) : D(0);
}
