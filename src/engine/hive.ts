/**
 * The hive's bees at work (spec 02, The simulation and Posts): how many bees
 * the brood makes, their castes, where the workers are posted and the honey
 * they make. Pure.
 */
import { add, D, mul, type Num, toNumber } from './num';
import { NOT_ACTING, type Acting } from './acting';
import { actingNow, heals } from './hero-rules';
import { depthOf, HEART, type Cell } from './map';
import { shellOf, type Shell } from './shells';
import { beelineInEffect } from './beeline';
import { byKey, frontOf, shellRecovery } from './front';
import { pastFront, magicIn, strikePlan, struckIn, type Arms, type StrikeInput, type StrikePlan } from './strike';
import { queenGives, workingNow, type Workings } from './levers';
import { unrestOf, huskTakes, laid, layingOn, pastThorns, surgesOf, struckable, waxPrice, type Laid, type Laying } from './husks';
import { bees } from './training';
import { combHoney, combIn } from './comb-levels';
import { cellGives, countedOn, type Counted } from './cell-levels';
import { builderPosts, priorityCells, type BuilderPost } from './builders';
import { achievementFactor, type DeedsOf } from './achievements';
import { harvesting, type Harvesting } from './rates';
import { TUNING } from './tuning';
import { robbedBy, thinnedBy, wallsHeld, type Woken } from './demon-rules';
import { dancedOn, flowersNow, gatheringOn, type Gathering } from './pollen';
import { splitScouts, studiedNow, type Scouting, type Sent } from './research';
import { regnumReach } from './regnum';
import type { Combs, GameState, Queen } from './state';
import { crowdDoes, laidFaster, NO_WORKS, stoodOf, workerPlaces, type Stood } from './work-rules';

export type { Bees } from './training';

/** Bees posted on one cell, those crowding it among them: workers harvesting there, builders raising it, chandlers laying wax on it or idle (at the Heart), soldiers striking from it or waiting (at the Heart), and (at the Heart only) the nurses, the melissae and the scouts. */
export interface Post {
  readonly workers: number;
  readonly chandlers: number;
  readonly builders: number;
  readonly soldiers: number;
  readonly nurses: number;
  readonly melissae: number;
  readonly scouts: number;
}

export { bees };

/** Each soldier's strike per second, before what its cell's level gives: its lever's, × Triplex's. */
export const strikePerSoldier = (state: DeedsOf, works: Workings): number => works.armoury.each * achievementFactor(state, 'strike');

/** Each melissa's magic per second, before a cell's rating: its lever's, and none while the Shrine is unraised. */
export const magicPerMelissa = (works: Workings): number => (works.shrine.level > 0 ? works.shrine.each : 0);

/** The cells the two arms reach on `cells`: the front's, and those deeper that an Onager's soldiers or, with a Shrine at work, melissae do. */
const reachedOn = (shell: Shell, cells: GameState['map']['cells'], magic: boolean, stood: Stood): string[] => {
  const on = frontOf(shell, cells);
  return [...on, ...pastFront(shell, cells, on, magic, stood)];
};

/** The cells among `keys` the orders stop short of (#563, #580): those that would raise unrest past the limit set, and none without one, nor once the shell's heart has fallen. */
const barredNow = (state: GameState, keys: () => readonly string[]): ReadonlySet<string> =>
  state.orders.limit !== null && surgesOf(state) !== null ? pastThorns(shellOf(state), state.map.cells, regnumReach(shellOf(state), state.regnum), state.orders.limit, keys()) : new Set();

/** Whether the hive has stopped at its limit on unrest: one set, and every cell of the front past it. */
export function atLimit(state: GameState): boolean {
  const front = frontOf(shellOf(state), state.map.cells);
  return state.orders.limit !== null && front.length > 0 && barredNow(state, () => front).size === front.length;
}

/** What the two arms are planned from, the buildings working as `works`: the levels of the hive's ground, the strike and the magic a bee gives, and the shell's recovery as the vows and Apertum leave it. */
export function armsInput(state: GameState, works: Workings): StrikeInput {
  const shell = shellOf(state);
  const cells = state.map.cells;
  const expansion = achievementFactor(state, 'expansion');
  const acting = actingNow(state);
  const magic = magicPerMelissa(works);
  const stood = stoodOf(state);
  return {
    acting,
    danced: dancedOn(acting, gatheringOn(flowersNow(state), state.hive.trained.scouts, 1)),
    barred: barredNow(state, () => reachedOn(shell, cells, magic > 0, stood)),
    counted: countedOn(shell, cells, state.levels),
    stood,
    aim: state.orders.aim,
    beeline: beelineInEffect(state)?.cells ?? null,
    each: strikePerSoldier(state, works) * acting.strike,
    magic,
    recovery: (key) => shellRecovery(shell, cells, key, expansion) * heals(acting, key),
    hold: (key) => cells[key]!.hold.toNumber(),
  };
}

/** The workers a Call to arms calls away from the honey: `heroes.callToArms` of those crowding it, past every place in `order`. */
export const calledFrom = (order: readonly Worked[], workers: number): number => Math.floor(TUNING.heroes.callToArms * Math.max(0, workers - order.reduce((n, c) => n + c.places, 0)));

/** The workers a Call to arms has at each task now: at the front among the soldiers, or laying wax among the chandlers. */
export function calledNow(state: GameState): { readonly soldiers: number; readonly chandlers: number } {
  const { crowd } = actingNow(state);
  const n = crowd === null ? 0 : calledFrom(harvestOrderOf(state), bees(state).workers);
  return { soldiers: crowd === 'strike' ? n : 0, chandlers: crowd === 'wax' ? n : 0 };
}

/** The bees of the two arms now: the soldiers, with the workers a Call to arms has among them, and the melissae. */
export const armsNow = (state: GameState): Arms => ({ soldiers: state.hive.trained.soldiers + calledNow(state).soldiers, melissae: state.hive.trained.melissae });

/** The plan worked out for each state, while it is held: a screen asks for it from a dozen places. */
const PLANS = new WeakMap<GameState, StrikePlan>();

/** The two arms now (`strikePlan`): the hive's soldiers on the front and its melissae within two cells of the hive's ground. */
export function strikePlanOf(state: GameState): StrikePlan {
  let plan = PLANS.get(state);
  if (plan === undefined) PLANS.set(state, (plan = strikePlan(shellOf(state), state.map.cells, armsNow(state), armsInput(state, workingNow(state)))));
  return plan;
}

/** The soldiers' strike per second on each cell they strike now, in the aim's order. */
export const strikes = (state: GameState): Record<string, number> => struckIn(strikePlanOf(state));

/** The melissae's magic getting through per second on each cell they work on now, the front's first, in the aim's order. */
export const magics = (state: GameState): Record<string, number> => magicIn(strikePlanOf(state));

/** Whether the shell's cell `key` is open: worn to nothing before the hive touched it, recovering nothing, and taken as soon as it does (spec 09, The two arms). */
export const isOpen = (state: Pick<GameState, 'map'>, key: string): boolean => state.map.cells[key]?.side === 'shell' && state.map.cells[key]!.hold.lte(0);

/** A shell cell's recovery per second now: a share of its full hold, × a Buer's beside it, under the vows the attempt is bound to, ÷ Apertum's. */
export const shellRecoveryOn = (state: GameState, key: string): number => shellRecovery(shellOf(state), state.map.cells, key, achievementFactor(state, 'expansion')) * heals(actingNow(state), key);

/** A held cell as workers take posts on it: its worth, what a worker makes there in its lever's honey, its places, and what one crowding it does. */
export interface Worked {
  readonly key: string;
  readonly worth: number;
  readonly places: number;
  readonly does: number;
}

/**
 * The held cells in the order workers take posts (spec 09, Honey): worth
 * most first, then the nearest the Heart, then by key. A cell is worth its
 * yield × what its level gives (`counted`), × the achievements on
 * the harvest (`honey.harvest`, Iterum's), and a deposit × Opus's too (`honey.deposits`); the yield
 * itself never changes. Its places are
 * `places.workers`, and a Granary's more (`stood`). A
 * deposit is worth × its comb's `combHoney` more (spec 04, Combs). The deposit an awake Valefor robs is worth ×
 * `demons.valefor` (spec 02, The shells' demons). Under a Honeyflow (`flow`) those crowding do as much as those in places, and a deposit may give more; with Rich ground it does, and with Open meadow every other cell (`meadow`).
 */
export function harvestOrder(shell: Shell, cells: Readonly<Record<string, Cell>>, honey: Harvesting, counted: Counted, combs: Combs, woken: Woken, stood: Stood = NO_WORKS, { flow, meadow }: Pick<Acting, 'flow' | 'meadow'> = NOT_ACTING): readonly Worked[] {
  const held: (Worked & { depth: number })[] = [];
  const robbed = robbedBy(shell, cells, woken);
  for (const [key, cell] of Object.entries(cells)) {
    if (cell.side !== 'hive') continue;
    const more = cell.yield > 1 ? honey.harvest * honey.deposits * combHoney(combIn(combs, key)) * (robbed.has(key) ? TUNING.demons.valefor : 1) * flow.deposits : honey.harvest * meadow;
    held.push({ key, worth: cell.yield * cellGives(counted(key)) * more, places: workerPlaces(stood, key), does: flow.full ? 1 : crowdDoes(stood.granary, key), depth: depthOf(shell, key) });
  }
  return held.sort((a, b) => b.worth - a.worth || a.depth - b.depth || byKey(a.key, b.key)).map(({ key, worth, places, does }) => ({ key, worth, places, does }));
}

/** The held cells in the order workers take posts now. */
export const harvestOrderOf = (state: GameState): readonly Worked[] => harvestOrder(shellOf(state), state.map.cells, harvesting(state), countedOn(shellOf(state), state.map.cells, state.levels), state.combs, state.woken, stoodOf(state), actingNow(state));

/** The brood's growth per second (spec 09, Bees): `brood.hatch` × the power on the hatching in `queen`, plus what the nurses add (`nursed`, which has it already)  × Transitus's (`hatching`). */
export const hatchRate = (nursed: number, queen: Queen, hatching: number): number => (TUNING.brood.hatch * queenGives(queen, 'Venus') + nursed) * hatching;

/** What the nurses at work add to the hatching now, a second, before the hive's own factors. */
export const nursedNow = (state: GameState): number => state.hive.trained.nurses * workingNow(state).nursery.each;

/** The brood's growth per second now, `nursed` of it the nurses' (as they work now unless given). */
export const hatchingNow = (state: GameState, nursed: number = nursedNow(state)): number => hatchRate(nursed, state.queen, achievementFactor(state, 'hatching')) * actingNow(state).hatch;

/** Workers at one cell: those in its places, and those crowding it, each doing `does`. A share of the crowd need not be a whole bee; `posts` counts whole ones. */
export interface AtWork {
  readonly key: string;
  readonly worth: number;
  readonly full: number;
  readonly crowd: number;
  readonly does: number;
}

/**
 * Where `workers` make honey (spec 09, Honey): they take the places of the
 * richest cells first, and once every place is taken the rest crowd the
 * `crowd.richest` richest, each cell's share of them in proportion to its
 * worth. Cells with none are left out.
 */
export function workersOn(order: readonly Worked[], workers: number): AtWork[] {
  let left = workers;
  const filled = order.map(({ key, worth, places, does }) => {
    const full = Math.min(left, places);
    left -= full;
    return { key, worth, full, crowd: 0, does };
  });
  const richest = filled.slice(0, TUNING.crowd.richest);
  const all = richest.reduce((n, c) => n + c.worth, 0);
  if (left > 0 && all > 0) for (const c of richest) c.crowd = (left * c.worth) / all;
  return filled.filter((c) => c.full + c.crowd > 0);
}

/** What the workers at a cell make a second there, in what one worker makes on plain ground at level 0. */
const madeAt = (c: AtWork): number => (c.full + c.crowd * c.does) * c.worth;

/** The honey per second `workers` make posted in `order` (`workersOn`), each `each` (its lever's) × the cell's worth, those crowding `does` of it. */
export const harvestRate = (order: readonly Worked[], workers: number, each: number): number => workersOn(order, workers).reduce((n, c) => n + madeAt(c), 0) * each;

/** `n` whole bees shared among `weights` in proportion, the odd ones to the largest parts left over, ties to the first. */
function shared(n: number, weights: readonly number[]): number[] {
  const parts = weights.map(Math.floor);
  const over = n - parts.reduce((t, p) => t + p, 0);
  const next = weights.map((_, i) => i).sort((a, b) => weights[b]! - parts[b]! - (weights[a]! - parts[a]!) || a - b);
  for (const i of next.slice(0, Math.max(0, Math.round(over)))) parts[i]!++;
  return parts;
}

/**
 * Each cell's posted bees, whole: chandlers on the cells they lay wax on
 * (`layingNow`), those with none to lay at the Heart; workers in their
 * places and crowding the richest cells (`workersOn`); builders on the cells they raise, those crowding
 * among them (`builderPosts`); nurses, melissae and scouts at
 * the Heart; soldiers on the held cells they strike across each edge from,
 * and soldiers with nothing to strike at the Heart. Cells with no one posted
 * are left out.
 */
export function posts(state: GameState): Readonly<Record<string, Post>> {
  const out: Record<string, Post> = {};
  const post = (key: string): Post => out[key] ?? { workers: 0, chandlers: 0, builders: 0, soldiers: 0, nurses: 0, melissae: 0, scouts: 0 };
  const { builders, nurses, melissae, scouts } = bees(state);
  // A worker called to arms is posted among those it works with.
  const called = calledNow(state);
  const soldiers = bees(state).soldiers + called.soldiers;
  const chandlers = bees(state).chandlers + called.chandlers;
  const laying = layingNow(state);
  for (const { key, chandlers: n } of laying) out[key] = { ...post(key), chandlers: n };
  const resting = chandlers - laying.reduce((n, l) => n + l.chandlers, 0);
  if (resting > 0) out[HEART] = { ...post(HEART), chandlers: resting };
  const working = workersNow(state);
  const crowd = shared(working.reduce((n, w) => n + w.crowd, 0), working.map((w) => w.crowd));
  working.forEach(({ key, full }, i) => (out[key] = { ...post(key), workers: full + crowd[i]! }));
  const building = buildersNow(state);
  for (const { key, builders: n } of building) if (n > 0) out[key] = { ...post(key), builders: n };
  const idle = builders - building.reduce((n, p) => n + p.builders, 0);
  if (idle > 0) out[HEART] = { ...post(HEART), builders: post(HEART).builders + idle };
  if (nurses > 0) out[HEART] = { ...post(HEART), nurses };
  // Melissae work from the Heart and never stand on the front.
  if (melissae > 0) out[HEART] = { ...post(HEART), melissae };
  // Scouts fly from the Heart to the shell's pollen cells and back.
  if (scouts > 0) out[HEART] = { ...post(HEART), scouts };
  const plan = strikePlanOf(state);
  let striking = 0;
  for (const c of [...plan.front, ...plan.deep]) {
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

/** Where the hive's builders work now, each at its lodge's work a second (`builderPosts`), the priority's cells first. */
export function buildersNow(state: GameState): BuilderPost[] {
  const shell = shellOf(state);
  const cells = state.map.cells;
  const works = workingNow(state);
  return builderPosts(shell, cells, state.levels, priorityCells(shell, cells, state.orders.priority), state.hive.trained.builders, works.lodge.each, state.groundworks);
}

/** The shell's unrest now, or null where none of its surges come (`surgesOf`). */
const roused = (state: GameState): number | null => (surgesOf(state) === null ? null : unrestOf(shellOf(state), state.map.cells, regnumReach(shellOf(state), state.regnum)));

/** Where the hive's chandlers lay wax now (`layingOn`), and how much a second: none where none of the shell's surges come, and none where every wall stands. */
export function layingNow(state: GameState): Laying[] {
  const shell = shellOf(state);
  const { cells } = state.map;
  const now = roused(state);
  if (now === null) return [];
  const works = workingNow(state);
  const { wax, thick } = actingNow(state);
  const takes = huskTakes(shell.surges!, now, thick.takes);
  const thinned = thinnedBy(shell, cells);
  const stood = stoodOf(state);
  return layingOn(shell, struckable(shell, cells), state.wax, state.hive.trained.chandlers + calledNow(state).chandlers, {
    takes,
    most: (key) => wallsHeld(thinned, key, wax.walls, thick.holds) * takes,
    faster: (key) => laidFaster(stood, key) * wax.faster,
    counted: countedOn(shell, cells, state.levels),
    each: works.chandlery.each * achievementFactor(state, 'wax'),
  });
}

/** The next second's laying (`laid`): the wax its chandlers lay and the honey it costs, as far as the honey in hand and the second's own cover it. */
export const waxNow = (state: GameState): Laid => laid(state.wax, layingNow(state), actingNow(state).wax.free ? 0 : waxPrice(roused(state) ?? 0), add(state.honey, honeyRate(state)));

/** The workers at the honey now: all but those a Call to arms has taken. */
const atHoney = (state: GameState): number => {
  const { soldiers, chandlers } = calledNow(state);
  return bees(state).workers - soldiers - chandlers;
};

/** The workers making honey now, cell by cell. */
export const workersNow = (state: GameState): AtWork[] => workersOn(harvestOrderOf(state), atHoney(state));

/** The honey per second the hive's posted workers make now, before any goes to wax. */
export const honeyRate = (state: GameState): Num => D(harvestRate(harvestOrderOf(state), atHoney(state), workingNow(state).heart.each));

/** The honey per second one cell's posted workers make. */
export function cellHoneyRate(state: GameState, key: string): Num {
  const at = workersNow(state).find((c) => c.key === key);
  return at ? mul(madeAt(at), workingNow(state).heart.each) : D(0);
}

/** Where the hive's scouts are now (`splitScouts`): at the pollen, and studying. None while the Dance floor is unraised. */
export const scoutingNow = (state: GameState): Scouting => splitScouts(sentNow(state));

/** What they have to go by now. */
export const sentNow = (state: GameState): Sent => {
  const floor = workingNow(state)['dance floor'];
  return { flowers: flowersNow(state), scouts: floor.level < 1 ? 0 : state.hive.trained.scouts, each: floor.each, baskets: actingNow(state).baskets, held: toNumber(state.pollen), busy: studiedNow(state) !== null };
};

/** Where the hive's scouts bring pollen from now. */
export const gatheringNow = (state: GameState): readonly Gathering[] => scoutingNow(state).at;
