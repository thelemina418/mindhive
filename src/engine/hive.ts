/**
 * The hive's bees at work (spec 02, The simulation and Posts): how many bees
 * the brood makes, their castes, where the workers are posted and the honey
 * they make. Pure.
 */
import { D, mul, type Num } from './num';
import { depthOf, HEART, neighbours, type Cell } from './map';
import { shellOf, type Shell } from './shells';
import { beelineInEffect } from './beeline';
import { byKey, front, shellRecovery } from './front';
import { strikePlan, struckIn, type StrikePlan } from './strike';
import { builderWork, honeyPerWorker, strengthFactor, strikePerSoldier } from './strength';
import { byWax, layersIn, layersOn, type Laying } from './husks';
import { bees, workersRoom } from './caste-mix';
import { combHoney, combIn } from './comb-levels';
import { builderPosts, levelIn, warmthOf, wayToFront, type BuilderPost, type Warmth } from './warmth';
import { builderRates, nursing } from './workplaces';
import { stintOn } from './build-up';
import { championsAt, championsAtWork } from './champion-post';
import { quickening } from './queen';
import { harvesting, rateFactor, type Harvesting } from './blessings';
import { glowOf, swayOf } from './sway';
import { asDeposits, combsActing, levelsNow, rulesNow } from './talisman-rules';
import { TUNING } from './tuning';
import { robbedBy, thrownBy, type Woken } from './demon-rules';
import { vowBrood } from './vows';
import type { Buildings, CellLevels, Combs, GameState, Queen, Strength, Vows } from './state';

export type { Bees } from './caste-mix';

/** Bees posted on one cell: workers harvesting there, workers laying wax there (`layers`), builders building it up, soldiers striking from it or waiting (at the Heart), harriers behind the edge they harry across, and (at the Heart only) workers waiting for a post and the nurses. */
export interface Post {
  readonly workers: number;
  readonly layers: number;
  readonly builders: number;
  readonly soldiers: number;
  readonly harriers: number;
  readonly waiting: number;
  readonly nurses: number;
}

export { bees };

/** The strike now (`strikePlan`): the hive's soldiers on the front, at the warmth over its ground, with the stingers of `strength` (the hive's own unless given), ♂'s blessing, the champions' room beside the lead (`championsAt`), and her recovery as the vows and Apertum leave it. */
export function strikePlanOf(state: GameState, strength: Strength = state.strength): StrikePlan {
  const shell = shellOf(state);
  const cells = state.map.cells;
  const vows = state.vows;
  const sway = swayOf(state);
  const w = warmthOf(shell, cells, state.levels, sway.glow);
  return strikePlan(shell, cells, bees(state).soldiers, {
    warmth: w,
    aim: state.orders.aim,
    beeline: beelineInEffect(state)?.cells ?? null,
    each: strikePerSoldier(state, strength),
    harder: sway.harder,
    recovery: (key) => shellRecovery(shell, cells, key, vows, sway.slower(key)),
    hold: (key) => cells[key]!.hold.toNumber(),
    extra: championsAt(shell, cells, w, championsAtWork(state)),
    reach: sway.rules,
  });
}

/** The soldiers' strike per second on each cell they strike now, in the aim's order, the hive's stingers included. */
export const strikes = (state: GameState): Record<string, number> => struckIn(strikePlanOf(state));

/**
 * A shell cell's recovery per second now: a share of its full hold, × a
 * Buer's beside it, under the vows the attempt is bound to, ÷
 * Apertum's, and less where it is harried.
 */
export function shellRecoveryOn(state: GameState, key: string): number {
  const harried = strikePlanOf(state).front.find((c) => c.key === key);
  return harried?.recovery ?? shellRecovery(shellOf(state), state.map.cells, key, state.vows, swayOf(state).slower(key));
}

/** A held cell as workers take posts on it: its worth, what a worker makes there in `honeyPerWorker`s, and how many workers it takes (its room). */
export interface Worked {
  readonly key: string;
  readonly worth: number;
  readonly cap: number;
}

/**
 * The held cells in the order workers take posts (spec 02, The tended hive,
 * Each step 2): worth most first, then the nearest the Heart, then by key. A
 * cell is worth its yield × `1 + levels.honey × level`, × the achievements on
 * the harvest (`honey.harvest`, Iterum's), and a deposit × ♀'s too (`honey.deposits`); the yield
 * itself never changes. It takes workers up to its room (`workersRoom`). A
 * deposit is worth × its comb's `combHoney` more (spec 04, Combs and
 * propolis), and × `nectary.honey` more beside a nectary (`nectaryHoney`, spec 07).
 * The blessings scale every cell, or every deposit, alike, so they never
 * change the order. The deposit an awake Valefor robs is worth ×
 * `demons.valefor`, and a nectary Raum throws down to level 0 stands idle
 * (spec 02, The shells' demons).
 */
export function harvestOrder(shell: Shell, cells: Readonly<Record<string, Cell>>, buildings: Buildings, honey: Harvesting, levels: CellLevels, combs: Combs, woken: Woken): readonly Worked[] {
  const held: (Worked & { depth: number })[] = [];
  const robbed = robbedBy(shell, cells, woken);
  const thrown = thrownBy(shell, cells, buildings, woken);
  const working = thrown.size === 0 ? buildings : Object.fromEntries(Object.entries(buildings).filter(([k, kind]) => !(kind === 'nectary' && thrown.has(k))));
  for (const [key, cell] of Object.entries(cells)) {
    // A building takes its cell from the workers.
    const cap = workersRoom(levels, buildings, combs, key);
    if (cell.side !== 'hive' || cap === 0) continue;
    const blessed = cell.yield > 1 ? honey.harvest * honey.deposits * nectaryHoney(shell, working, key) * combHoney(combIn(combs, key) + (honey.richer ?? 0)) * (robbed.has(key) ? TUNING.demons.valefor : 1) : honey.harvest;
    const level = 1 + TUNING.levels.honey * levelIn(levels, key);
    held.push({ key, worth: cell.yield * level * blessed, cap, depth: depthOf(shell, key) });
  }
  return held.sort((a, b) => b.worth - a.worth || a.depth - b.depth || byKey(a.key, b.key)).map(({ key, worth, cap }) => ({ key, worth, cap }));
}

/** The held cells in the order workers take posts now. */
export const harvestOrderOf = (state: GameState): readonly Worked[] => {
  const rules = rulesNow(state);
  return harvestOrder(shellOf(state), asDeposits(state.map.cells, rules.deposits), state.buildings, { ...harvesting(state), richer: swayOf(state).richer }, state.levels, combsActing(state.map.cells, state.combs, rules), state.woken);
};

/** What a nectary among `buildings` makes of the honey on the held deposit `key`: × `nectary.honey` where one stands beside it, else × 1. Nectaries don't stack. */
export const nectaryHoney = (shell: Shell, buildings: Buildings, key: string): number => (neighbours(shell, key).some((n) => buildings[n] === 'nectary') ? TUNING.nectary.honey : 1);

/** The brood's growth per second (spec 02, The tended hive, Each step 1): `brood.hatch` plus `nurse.hatch` × the warmth each nurse works at (`nursing`, their warmths added up), × the brood factor of `strength`, × `queen`'s Quickening, × Ascesis's factor among `vows` and × ♃'s blessing (`hatching`). */
export const hatchRate = (nursed: number, strength: Strength, queen: Queen, vows: Vows, hatching: number): number =>
  (TUNING.brood.hatch + TUNING.nurse.hatch * nursed) * strengthFactor(strength, 'brood') * quickening(queen) * vowBrood(vows) * hatching;

/** The warmths the hive's nurses work at now, added up (`nursing`). */
export const nursedNow = (state: GameState): number => nursing(state.buildings, levelsNow(state), warmth(state), state.hive.nurses, swayOf(state).nursing);

/** What the nurses add to the hatching now, per second: their `nurse.hatch` each, under the same multipliers as the rest of it. */
export const nursesHatching = (state: GameState): number => hatchingNow(state) - hatchRate(0, state.strength, state.queen, state.vows, rateFactor(state, 'Jupiter'));

/** The brood's growth per second now, with `strength` (the hive's own unless given): `hatchRate` of the nurses, under the vows the attempt is bound to. */
export const hatchingNow = (state: GameState, strength: Strength = state.strength): number => hatchRate(nursedNow(state), strength, state.queen, state.vows, rateFactor(state, 'Jupiter'));

/** The honey per second `workers` make posted in `order`: each cell taking at most its cap, each worker `each` (`honeyPerWorker`) × the cell's worth. */
export function harvestRate(order: readonly Worked[], workers: number, each: number): number {
  let left = workers;
  let yields = 0;
  for (const cell of order) {
    if (left <= 0) break;
    const n = Math.min(left, cell.cap);
    yields += n * cell.worth;
    left -= n;
  }
  return yields * each;
}

/**
 * Each cell's posted bees: workers laying wax on the cells they lay on
 * (`layingNow`), then workers on held cells in the harvest's order, up
 * to each cell's room, the rest waiting at the Heart; builders on the cells
 * they build up (`builderPosts`), the rest at the Heart; nurses at the Heart;
 * soldiers on the held cells they strike across each edge from, harriers on
 * the warmest held cell beside the cell they harry, and soldiers waiting at
 * the Heart. Cells with no one posted are left out.
 */
export function posts(state: GameState): Readonly<Record<string, Post>> {
  const out: Record<string, Post> = {};
  const post = (key: string): Post => out[key] ?? { workers: 0, layers: 0, builders: 0, soldiers: 0, harriers: 0, waiting: 0, nurses: 0 };
  const { workers, builders, soldiers, nurses } = bees(state);
  const laying = layingNow(state);
  for (const { key, layers } of laying) out[key] = { ...post(key), layers };
  let left = workers - layersIn(laying);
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
  const plan = strikePlanOf(state);
  let striking = 0;
  for (const c of plan.front) {
    for (const e of c.edges) {
      if (c.strike === 0 || e.soldiers === 0) continue;
      out[e.from] = { ...post(e.from), soldiers: post(e.from).soldiers + e.soldiers };
      striking += e.soldiers;
    }
  }
  const behind = plan.front.find((c) => c.key === plan.lead)?.edges[0]?.from;
  if (plan.harriers > 0 && behind !== undefined) out[behind] = { ...post(behind), harriers: plan.harriers };
  const waiting = soldiers - striking - (behind === undefined ? 0 : plan.harriers);
  if (waiting > 0) out[HEART] = { ...post(HEART), soldiers: post(HEART).soldiers + waiting };
  return out;
}

/** The warmth over the hive's held ground now. */
export const warmth = (state: GameState): Warmth => warmthOf(shellOf(state), state.map.cells, state.levels, glowOf(state));

/** Where the hive's builders work now: at the build-up order's first building while the honey keeps them there (`stintOn`), and the rest building up cells (`builderPosts`), on the way to the front first. */
export function buildersNow(state: GameState): BuilderPost[] {
  const shell = shellOf(state);
  const w = warmth(state);
  const rates = builderRates(state.buildings, levelsNow(state), w, bees(state).builders, builderWork(state.strength));
  const stint = stintOn(state.orders.buildUp, { shell, cells: state.levels, buildings: state.buildings, levels: state.buildingLevels }, rates, state.honey, state.hive.raising);
  const at = stint?.paid ? rates.slice(0, stint.builders).map((rate) => ({ key: stint.cell, rate })) : [];
  return [...at, ...builderPosts(shell, state.map.cells, state.levels, wayToFront(shell, state.map.cells, w, front(state)), rates.slice(at.length))];
}

/** Where the hive's workers lay wax now (spec 02, The tended hive, Push back, Laying), before any makes honey: none on a shell that sends no husks. */
export function layingNow(state: GameState): Laying[] {
  const shell = shellOf(state);
  if (shell.husks === null) return [];
  return layersOn(byWax(shell, state.map.cells, state.walls), state.walls, bees(state).workers);
}

/** The honey per second the hive's posted workers make now: those laying wax make none. */
export const honeyRate = (state: GameState, strength: Strength = state.strength): Num =>
  D(harvestRate(harvestOrderOf(state), bees(state).workers - layersIn(layingNow(state)), honeyPerWorker(strength)));

/** The honey per second one cell's posted workers make. */
export function cellHoneyRate(state: GameState, key: string): Num {
  const post = posts(state)[key];
  const worked = harvestOrderOf(state).find((c) => c.key === key);
  return post && worked ? mul(post.workers * worked.worth, honeyPerWorker(state.strength)) : D(0);
}
