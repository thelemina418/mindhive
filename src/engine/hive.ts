/**
 * The hive's bees at work (spec 02, The simulation and Posts): how many bees
 * the brood makes, their castes, where the workers are posted and the honey
 * they make. Pure.
 */
import { D, mul, type Num } from './num';
import { depthOf, HEART, type Cell } from './map';
import { shellOf, type Shell } from './shells';
import { beelineInEffect } from './beeline';
import { byKey, front, shellRecovery } from './front';
import { strikePlan, struckIn, type StrikePlan } from './strike';
import { workingNow, type Workings } from './levers';
import { byWax, layersIn, layersOn, type Laying } from './husks';
import { atWork, bees } from './training';
import { workersRoom } from './room';
import { combHoney, combIn } from './comb-levels';
import { builderPosts, levelIn, warmthOf, wayToFront, type BuilderPost, type Warmth } from './warmth';
import { quickening } from './queen';
import { achievementFactor, type DeedsOf } from './achievements';
import { harvesting, type Harvesting } from './rates';
import { TUNING } from './tuning';
import { chilledBy, robbedBy, type Woken } from './demon-rules';
import { vowBrood } from './vows';
import type { Buildings, CellLevels, Combs, GameState, Queen, Vows } from './state';

export type { Bees } from './training';

/** Bees posted on one cell: workers harvesting there, workers laying wax there (`layers`), builders building it up, soldiers striking from it or waiting (at the Heart), and (at the Heart only) workers waiting for a post and the nurses. */
export interface Post {
  readonly workers: number;
  readonly layers: number;
  readonly builders: number;
  readonly soldiers: number;
  readonly waiting: number;
  readonly nurses: number;
}

export { bees };

/** Each soldier's strike per second, before the warmth it stands at: its lever's, × Triplex's. */
export const strikePerSoldier = (state: DeedsOf, works: Workings): number => works.armoury.each * achievementFactor(state, 'strike');

/** The bees of each trained caste at work now: none of one whose building is stopped. */
const working = (state: GameState, works: Workings) => atWork(state.hive.trained, works);

/** The strike now (`strikePlan`): the hive's soldiers on the front, at the warmth over its ground and the strike their armoury gives them, and her recovery as the vows and Apertum leave it. */
export function strikePlanOf(state: GameState): StrikePlan {
  const works = workingNow(state);
  const shell = shellOf(state);
  const cells = state.map.cells;
  const vows = state.vows;
  const expansion = achievementFactor(state, 'expansion');
  return strikePlan(shell, cells, working(state, works).soldiers, {
    warmth: warmth(state),
    aim: state.orders.aim,
    beeline: beelineInEffect(state)?.cells ?? null,
    each: strikePerSoldier(state, works),
    recovery: (key) => shellRecovery(shell, cells, key, vows, expansion),
    hold: (key) => cells[key]!.hold.toNumber(),
  });
}

/** The soldiers' strike per second on each cell they strike now, in the aim's order. */
export const strikes = (state: GameState): Record<string, number> => struckIn(strikePlanOf(state));

/** A shell cell's recovery per second now: a share of its full hold, × a Buer's beside it, under the vows the attempt is bound to, ÷ Apertum's. */
export const shellRecoveryOn = (state: GameState, key: string): number => shellRecovery(shellOf(state), state.map.cells, key, state.vows, achievementFactor(state, 'expansion'));

/** A held cell as workers take posts on it: its worth, what a worker makes there in its lever's honey, and how many workers it takes (its room). */
export interface Worked {
  readonly key: string;
  readonly worth: number;
  readonly cap: number;
}

/**
 * The held cells in the order workers take posts (spec 02, The tended hive,
 * Each step 2): worth most first, then the nearest the Heart, then by key. A
 * cell is worth its yield × `1 + levels.honey × level`, × the achievements on
 * the harvest (`honey.harvest`, Iterum's), and a deposit × Opus's too (`honey.deposits`); the yield
 * itself never changes. It takes workers up to its room (`workersRoom`). A
 * deposit is worth × its comb's `combHoney` more (spec 04, Combs). The deposit an awake Valefor robs is worth ×
 * `demons.valefor` (spec 02, The shells' demons).
 */
export function harvestOrder(shell: Shell, cells: Readonly<Record<string, Cell>>, buildings: Buildings, honey: Harvesting, levels: CellLevels, combs: Combs, woken: Woken): readonly Worked[] {
  const held: (Worked & { depth: number })[] = [];
  const robbed = robbedBy(shell, cells, woken);
  for (const [key, cell] of Object.entries(cells)) {
    // A building takes its cell from the workers.
    const cap = workersRoom(levels, buildings, combs, key);
    if (cell.side !== 'hive' || cap === 0) continue;
    const more = cell.yield > 1 ? honey.harvest * honey.deposits * combHoney(combIn(combs, key)) * (robbed.has(key) ? TUNING.demons.valefor : 1) : honey.harvest;
    const level = 1 + TUNING.levels.honey * levelIn(levels, key);
    held.push({ key, worth: cell.yield * level * more, cap, depth: depthOf(shell, key) });
  }
  return held.sort((a, b) => b.worth - a.worth || a.depth - b.depth || byKey(a.key, b.key)).map(({ key, worth, cap }) => ({ key, worth, cap }));
}

/** The held cells in the order workers take posts now. */
export const harvestOrderOf = (state: GameState): readonly Worked[] => harvestOrder(shellOf(state), state.map.cells, state.buildings, harvesting(state), state.levels, state.combs, state.woken);

/** The brood's growth per second (spec 09, Bees): `brood.hatch` plus what the nurses add (`nursed`), × `queen`'s Quickening, × Ascesis's factor among `vows` and × Transitus's (`hatching`). */
export const hatchRate = (nursed: number, queen: Queen, vows: Vows, hatching: number): number => (TUNING.brood.hatch + nursed) * quickening(queen) * vowBrood(vows) * hatching;

/** What the nurses at work add to the hatching now, a second, before the hive's own factors. */
export function nursedNow(state: GameState): number {
  const works = workingNow(state);
  return working(state, works).nurses * works.nursery.each;
}

/** The brood's growth per second now, `nursed` of it the nurses' (as they work now unless given), under the vows the attempt is bound to. */
export const hatchingNow = (state: GameState, nursed: number = nursedNow(state)): number => hatchRate(nursed, state.queen, state.vows, achievementFactor(state, 'hatching'));

/** The honey per second `workers` make posted in `order`: each cell taking at most its cap, each worker `each` (its lever's) × the cell's worth. */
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
 * soldiers on the held cells they strike across each edge from, and soldiers
 * waiting at the Heart. Cells with no one posted are left out.
 */
export function posts(state: GameState): Readonly<Record<string, Post>> {
  const out: Record<string, Post> = {};
  const post = (key: string): Post => out[key] ?? { workers: 0, layers: 0, builders: 0, soldiers: 0, waiting: 0, nurses: 0 };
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
  const waiting = soldiers - striking;
  if (waiting > 0) out[HEART] = { ...post(HEART), soldiers: post(HEART).soldiers + waiting };
  return out;
}

/** The warmth over the hive's held ground now. */
export const warmth = (state: GameState): Warmth => warmthOf(shellOf(state), state.map.cells, state.levels, chilledBy(shellOf(state), state.map.cells));

/** Where the hive's builders work now, each at its lodge's work a second (`builderPosts`), on the way to the front first. */
export function buildersNow(state: GameState): BuilderPost[] {
  const shell = shellOf(state);
  const works = workingNow(state);
  const rates = Array.from({ length: working(state, works).builders }, () => works.lodge.each);
  return builderPosts(shell, state.map.cells, state.levels, wayToFront(shell, state.map.cells, warmth(state), front(state)), rates);
}

/** Where the hive's workers lay wax now (spec 02, The tended hive, Push back, Laying), before any makes honey: none on a shell that sends no husks. */
export function layingNow(state: GameState): Laying[] {
  const shell = shellOf(state);
  if (shell.husks === null) return [];
  return layersOn(byWax(shell, state.map.cells, state.walls), state.walls, bees(state).workers);
}

/** The honey per second the hive's posted workers make now: those laying wax make none. */
export const honeyRate = (state: GameState): Num =>
  D(harvestRate(harvestOrderOf(state), bees(state).workers - layersIn(layingNow(state)), workingNow(state).heart.each));

/** The honey per second one cell's posted workers make. */
export function cellHoneyRate(state: GameState, key: string): Num {
  const post = posts(state)[key];
  const worked = harvestOrderOf(state).find((c) => c.key === key);
  return post && worked ? mul(post.workers * worked.worth, workingNow(state).heart.each) : D(0);
}
