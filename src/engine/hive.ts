/**
 * The hive's bees at work (spec 02, The simulation and Posts): how many bees
 * the brood makes, their castes, where the workers are posted and the honey
 * they make. Pure.
 */
import { D, mul, type Num } from './num';
import { depthOf, HEART, neighbours, type Cell } from './map';
import { shellOf, type Shell } from './shells';
import { rallyInEffect } from './rally';
import { byKey, front, shellRecovery, strikesBy } from './front';
import { strengthFactor, strikePerSoldier } from './strength';
import { bees, cellRoom } from './caste-mix';
import { builderPosts, levelIn, warmthOf, wayToFront, type BuilderPost, type Warmth } from './warmth';
import { builderRates, nursing } from './workplaces';
import { stintOn } from './build-up';
import { quickening } from './queen';
import { harvesting, rateFactor, type Harvesting } from './blessings';
import { TUNING } from './tuning';
import { vowBrood, vowsNow } from './vows';
import type { Buildings, CellLevels, GameState, Queen, Strength, VowId } from './state';

export type { Bees } from './caste-mix';

/** Bees posted on one cell: workers harvesting there, builders building it up, soldiers there, and (at the Heart only) workers waiting for a post and the nurses. */
export interface Post {
  readonly workers: number;
  readonly builders: number;
  readonly soldiers: number;
  readonly waiting: number;
  readonly nurses: number;
}

export { bees };

/** The soldiers' strike per second on each cell they strike now, the hive's stingers included. */
export const strikes = (state: GameState): Record<string, number> =>
  strikesBy(shellOf(state), state.map.cells, bees(state).soldiers, { push: state.orders.push, rally: rallyInEffect(state), each: strikePerSoldier(state) });

/** A shell cell's recovery per second, under the vows the attempt is bound to (or, in the bivouac, those taken), ÷ ☿'s blessing. */
export const shellRecoveryOn = (state: GameState, key: string): number => shellRecovery(shellOf(state), key, vowsNow(state), rateFactor(state, 'Mercury'));

/** A held cell as workers take posts on it: its worth, what a worker makes there in `harvest.honey`s, and how many workers it takes (its room). */
export interface Worked {
  readonly key: string;
  readonly worth: number;
  readonly cap: number;
}

/**
 * The held cells in the order workers take posts (spec 02, The tended hive,
 * Each step 2): worth most first, then the nearest the Heart, then by key. A
 * cell is worth its yield × `1 + levels.honey × level`, × ☉'s blessing
 * (`honey.harvest`), and a deposit × ♀'s too (`honey.deposits`); the yield
 * itself never changes. It takes workers up to its room (`cellRoom`). A
 * comb's cell is worth × `comb.yield` more (spec 04, Buildings), and a
 * deposit beside a nectary × `nectary.honey` more (`nectaryHoney`, spec 07).
 * The blessings scale every cell, or every deposit, alike, so they never
 * change the order.
 */
export function harvestOrder(shell: Shell, cells: Readonly<Record<string, Cell>>, buildings: Buildings, honey: Harvesting, levels: CellLevels): readonly Worked[] {
  const held: (Worked & { depth: number })[] = [];
  for (const [key, cell] of Object.entries(cells)) {
    // A building takes its cell from the workers, a comb's apart.
    if (cell.side !== 'hive' || cellRoom(levels, buildings, key) === 0) continue;
    const comb = buildings[key] === 'comb';
    const blessed = cell.yield > 1 ? honey.harvest * honey.deposits * nectaryHoney(shell, buildings, key) : honey.harvest;
    const level = 1 + TUNING.levels.honey * levelIn(levels, key);
    held.push({ key, worth: cell.yield * level * blessed * (comb ? TUNING.comb.yield : 1), cap: cellRoom(levels, buildings, key), depth: depthOf(shell, key) });
  }
  return held.sort((a, b) => b.worth - a.worth || a.depth - b.depth || byKey(a.key, b.key)).map(({ key, worth, cap }) => ({ key, worth, cap }));
}

/** The held cells in the order workers take posts now. */
export const harvestOrderOf = (state: GameState): readonly Worked[] => harvestOrder(shellOf(state), state.map.cells, state.buildings, harvesting(state), state.levels);

/** What a nectary among `buildings` makes of the honey on the held deposit `key`: × `nectary.honey` where one stands beside it, else × 1. Nectaries don't stack. */
export const nectaryHoney = (shell: Shell, buildings: Buildings, key: string): number => (neighbours(shell, key).some((n) => buildings[n] === 'nectary') ? TUNING.nectary.honey : 1);

/** The brood's growth per second (spec 02, The tended hive, Each step 1): `brood.hatch` plus `nurse.hatch` × the warmth each nurse works at (`nursing`, their warmths added up), × the brood factor of `strength`, × `queen`'s Quickening, × Ascesis's factor among `vows` and × ♃'s blessing (`hatching`). */
export const hatchRate = (nursed: number, strength: Strength, queen: Queen, vows: readonly VowId[], hatching: number): number =>
  (TUNING.brood.hatch + TUNING.nurse.hatch * nursed) * strengthFactor(strength, 'brood') * quickening(queen) * vowBrood(vows) * hatching;

/** The warmths the hive's nurses work at now, added up (`nursing`). */
export const nursedNow = (state: GameState): number => nursing(state.buildings, state.buildingLevels, warmth(state), state.hive.nurses);

/** What the nurses add to the hatching now, per second: their `nurse.hatch` each, under the same multipliers as the rest of it. */
export const nursesHatching = (state: GameState): number => hatchingNow(state) - hatchRate(0, state.strength, state.queen, vowsNow(state), rateFactor(state, 'Jupiter'));

/** The brood's growth per second now, with `strength` (the hive's own unless given): `hatchRate` of the nurses, under the vows the attempt is bound to. */
export const hatchingNow = (state: GameState, strength: Strength = state.strength): number => hatchRate(nursedNow(state), strength, state.queen, vowsNow(state), rateFactor(state, 'Jupiter'));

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
export function strikerPost(shell: Shell, cells: Readonly<Record<string, Cell>>, key: string): string {
  const beside = neighbours(shell, key).filter((k) => cells[k]?.side === 'hive');
  return beside.sort((a, b) => depthOf(shell, a) - depthOf(shell, b) || (a < b ? -1 : 1))[0] ?? HEART;
}

/**
 * Each cell's posted bees: workers on held cells in the harvest's order, up
 * to each cell's room, the rest waiting at the Heart; builders on the cells
 * they build up (`builderPosts`), the rest at the Heart; nurses at the Heart;
 * soldiers beside the cells they strike, in proportion to each cell's share,
 * and every soldier at the Heart while nothing is struck. Cells with no one
 * posted are left out.
 */
export function posts(state: GameState): Readonly<Record<string, Post>> {
  const out: Record<string, Post> = {};
  const post = (key: string): Post => out[key] ?? { workers: 0, builders: 0, soldiers: 0, waiting: 0, nurses: 0 };
  const shell = shellOf(state);
  const { workers, builders, soldiers, nurses } = bees(state);
  let left = workers;
  for (const { key, cap } of harvestOrderOf(state)) {
    if (left <= 0) break;
    const n = Math.min(left, cap);
    out[key] = { ...post(key), workers: n };
    left -= n;
  }
  if (left > 0) out[HEART] = { ...post(HEART), waiting: left };
  const building = buildersNow(state);
  for (const { key } of building) out[key] = { ...post(key), builders: post(key).builders + 1 };
  if (builders > building.length) out[HEART] = { ...post(HEART), builders: post(HEART).builders + builders - building.length };
  if (nurses > 0) out[HEART] = { ...post(HEART), nurses };
  const struck = Object.entries(strikes(state)).map(([key, strike]) => ({ key, strike }));
  if (struck.length === 0) {
    if (soldiers > 0) out[HEART] = { ...post(HEART), soldiers };
    return out;
  }
  apportion(struck, soldiers).forEach((n, i) => {
    if (n === 0) return;
    const at = strikerPost(shell, state.map.cells, struck[i]!.key);
    out[at] = { ...post(at), soldiers: post(at).soldiers + n };
  });
  return out;
}

/** The warmth over the hive's held ground now. */
export const warmth = (state: GameState): Warmth => warmthOf(shellOf(state), state.map.cells, state.levels);

/** Where the hive's builders work now: at the build-up order's first building while the honey keeps them there (`stintOn`), and the rest building up cells (`builderPosts`), on the way to the front first. */
export function buildersNow(state: GameState): BuilderPost[] {
  const shell = shellOf(state);
  const w = warmth(state);
  const rates = builderRates(state.buildings, state.buildingLevels, w, bees(state).builders);
  const stint = stintOn(state.orders.buildUp, state.buildings, state.buildingLevels, rates, state.honey, state.hive.raising);
  const at = stint?.paid ? rates.slice(0, stint.builders).map((rate) => ({ key: stint.cell, rate })) : [];
  return [...at, ...builderPosts(shell, state.map.cells, state.levels, wayToFront(shell, state.map.cells, w, front(state)), rates.slice(at.length))];
}

/** The honey per second the hive's posted workers make now. */
export const honeyRate = (state: GameState): Num => D(harvestRate(harvestOrderOf(state), bees(state).workers));

/** The honey per second one cell's posted workers make. */
export function cellHoneyRate(state: GameState, key: string): Num {
  const post = posts(state)[key];
  const worked = harvestOrderOf(state).find((c) => c.key === key);
  return post && worked ? mul(post.workers * worked.worth, TUNING.harvest.honey) : D(0);
}
