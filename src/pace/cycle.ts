/**
 * The plain player's cycle (spec 03 to spec 05, Pace runner): a session, its
 * breather, and tending. The pace run plays it, and so does each copy the
 * plain player plays forward before it buys (`buy.ts`).
 */
import { bees, byKey, combAsksOn, heldDeposit, propolis, apply, isSession, warmth, warmthAt, kindsHeld, mayOrderLevel, permits, propolisOf, copyPrice, shellOf, strengthReadout, type Action, type BuildingKind, type GameState, type StrengthKind } from '../engine/engine';
import { siteFor } from './sites';
import { placeTalismans } from './talismans';
import { pickDreams } from './dreams';
import { drawBeeline } from './beeline';

/** One focus session of the plain player: 50 minutes, fully visible (all trusted). */
export const FOCUS_MINUTES = 50;
/**
 * How often the runner, and each copy the plain player plays forward, reads
 * the game while it plays, in wall-clock ms. A stretch in which ground
 * changed hands is read again second by second, so what happened in it is
 * timed to the step.
 */
export const LOOK_MS = 60 * 1000;
/** Wall-clock time the player spends tending. Tending is frozen, so it only moves the clock. */
export const TENDING_SECONDS = 5 * 60;

/** Applies `action`, throwing when the engine refuses it: the plain player only plays what it may. */
export function act(state: GameState, action: Action): GameState {
  const next = apply(state, action);
  if (next === state) throw new Error(`pace: ${action.type} refused`);
  return next;
}

/**
 * The plain player's way back to tending after a session or breather ends:
 * the honesty report answered `Working` if one is owed, then the return
 * report closed with `Tend`.
 */
export function backToTending(state: GameState, at: number): GameState {
  const answered = state.honesty ? act(state, { type: 'answerHonesty', working: true, at }) : state;
  return answered.report ? act(answered, { type: 'dismiss', at }) : answered;
}

/** How many times a comb level's workers the plain player's hive must have before it raises the level (spec 04, Combs and propolis). */
export const COMB_SPARE = 4;

/**
 * The held deposit whose comb the plain player raises (spec 04, Combs and
 * propolis): the highest yield, then the warmest, ties by key; null with
 * none held.
 */
export function combFor(state: GameState): string | null {
  const heat = warmth(state);
  const cells = state.map.cells;
  return Object.keys(cells).filter((key) => heldDeposit(state, key)).sort((a, b) => cells[b]!.yield - cells[a]!.yield || warmthAt(heat, b) - warmthAt(heat, a) || byKey(a, b))[0] ?? null;
}

/**
 * The plain player's tending (spec 04, The tended hive, The plain player;
 * Combs and propolis; spec 07, Talismans; spec 06, The spheres' virtues):
 * it draws its beeline to a waking demon (`drawBeeline`), re-places its
 * talismans (`placeTalismans`) and makes Somnium's pick (`pickDreams`); keeps the caste mix an attempt starts with; raises
 * one comb level on its deposit (`combFor`) when the hive's workers are at
 * least `COMB_SPARE` × what the level asks; buys a measure of propolis
 * whenever the honey covers one; and puts every building into the build-up
 * order (`orderEvery`). Its sites are marked as each session begins
 * (`markSites`), after its buying of strength.
 */
export function tend(state: GameState, at: number): GameState {
  state = pickDreams(placeTalismans(drawBeeline(state, at), at), nextHabit(state), at);
  const comb = combFor(state);
  if (comb !== null && bees(state).workers >= COMB_SPARE * combAsksOn(state, comb)) state = act(state, { type: 'raiseComb', cell: comb, at });
  while (permits(state, { type: 'buyPropolis' }) === true) state = act(state, { type: 'buyPropolis', at });
  return orderEvery(state, at);
}

/** `state` with every level each standing building still lacks put into the build-up order, in the order they stand, as far as the map has what each level asks (spec 04, Late buildings): it moves no building to meet a need. */
export function orderEvery(state: GameState, at: number): GameState {
  for (const cell of Object.keys(state.buildings)) {
    while (mayOrderLevel(state, cell)) state = act(state, { type: 'orderLevel', cell, at });
  }
  return state;
}

/** The plain player's own list of kinds (spec 04, The tended hive, The plain player): an armoury, a nursery, a lodge, in turn. */
export const BUILD_LIST: readonly BuildingKind[] = ['armoury', 'nursery', 'lodge'];

/** The list on a shell that sends husks: a chandlery fourth (spec 04, The plain player: "On Lilith it also places a chandlery, fourth"). */
export const WALLED_LIST: readonly BuildingKind[] = [...BUILD_LIST, 'chandlery'];

/** The plain player's list on the shell `state` attempts: a chandlery fourth where she sends husks, and the nectary last once ♀ grants it (#352). */
export const buildList = (state: GameState): readonly BuildingKind[] => {
  const list = shellOf(state).husks === null ? BUILD_LIST : WALLED_LIST;
  return kindsHeld(state).includes('nectary') ? [...list, 'nectary'] : list;
};

/**
 * The plain player's sites (spec 04, The tended hive, The plain player),
 * marked in tending as a session begins: the list's next kinds in turn (the
 * buildings standing and sites marked so far say where in it the player is),
 * each at the cell its rule chooses on held ground (`siteFor`), as far as
 * the free propolis go, each copy at its price (`copyPrice`): a kind whose
 * next copy the free propolis won't cover is passed over. A kind its rule finds no cell for (a
 * nectary with no held deposit beside free ground) is passed over for the
 * next in the list that has one, and a point is kept back for the nectary
 * until it stands (#352). Each stands at once on held ground,
 * and goes into the build-up order (`orderEvery`).
 */
export function markSites(state: GameState, at: number): GameState {
  const marked = (s: GameState): number => Object.keys(s.buildings).length + Object.keys(s.sites).length;
  let free = propolis(state).total - propolis(state).used;
  for (;;) {
    const list = buildList(state);
    const turn = marked(state);
    // A point kept back for the nectary until it stands: at an attempt's start no deposit is held to set it beside (#352).
    const owed = list.includes('nectary') && !Object.values({ ...state.buildings, ...state.sites }).includes('nectary') ? propolisOf('nectary') : 0;
    const room = (kind: BuildingKind): number => (kind === 'nectary' ? free : free - owed);
    const next = list.map((_k, i) => list[(turn + i) % list.length]!).find((kind) => copyPrice(state, kind) <= room(kind) && siteFor(state, kind) !== null);
    if (next === undefined) return orderEvery(state, at);
    free -= copyPrice(state, next);
    state = act(state, { type: 'place', kind: next, cell: siteFor(state, next)!, at });
  }
}

/** What a purchase buys: a kind's next level, or the next measure of propolis. */
export type Bought = StrengthKind | 'propolis';

/** A purchase on sale: what it buys, its price in honey, whether the honey covers it, and the action that buys it. */
export interface Purchase {
  readonly what: Bought;
  readonly price: number;
  readonly affordable: boolean;
  readonly action: Action;
}

/**
 * What tending may buy now, from `strengthReadout` (spec 05, Engine): each
 * kind's next level, then the next measure of propolis. Every purchase the
 * readout offers belongs here, so the could-afford count and the plain
 * player's buying see them all.
 */
export function purchases(state: GameState): Purchase[] {
  const at = state.clock!;
  const { kinds, propolis } = strengthReadout(state);
  return [
    ...kinds.map(({ kind, price, affordable }): Purchase => ({ what: kind, price, affordable, action: { type: 'buyLevel', kind, at } })),
    { what: 'propolis', price: propolis.price, affordable: propolis.affordable, action: { type: 'buyPropolis', at } },
  ];
}

/** The purchases the honey covers now, cheapest first; a tie keeps `purchases`' order (the sort is stable). */
export const affordable = (state: GameState): Purchase[] =>
  purchases(state)
    .filter((p) => p.affordable)
    .sort((a, b) => a.price - b.price);

/** Plays `state` to wall-clock `to`, or stops short of it; the cycle stops wherever a walk does. */
export type Walk = (state: GameState, to: number) => GameState;

/** Where a cycle left the game: its state and clock, whether the session ended and a breather was played out, and whether a walk stopped short. */
export interface Cycled {
  readonly state: GameState;
  readonly at: number;
  readonly session: boolean;
  readonly breather: boolean;
  readonly stopped: boolean;
}

/** The habit the plain player's next session is on: its active habits in turn, in the order made, by the sessions played so far (null with none). */
export function nextHabit(state: GameState): string | null {
  const habits = state.habits.filter((h) => !h.archived);
  return habits.length ? habits[state.history.filter(isSession).length % habits.length]!.id : null;
}

/**
 * From tending at `at`: the plain player's sites marked (`markSites`), then
 * a 50-minute session on the next habit in rotation,
 * ended at its plan, the way back to tending (`backToTending`), then the
 * banked breather in full and the way back again. Each stretch is played by
 * `walk`; when one stops short, so does the cycle.
 */
export function sessionAndBreather(state: GameState, at: number, walk: Walk): Cycled {
  state = act(markSites(state, at), { type: 'beginFocus', habit: nextHabit(state), minutes: FOCUS_MINUTES, at });
  at += FOCUS_MINUTES * 60 * 1000;
  state = walk(state, at);
  if (state.clock! < at) return { state, at: state.clock!, session: false, breather: false, stopped: true };
  // Overrun is on by default: the plain player ends its session at the plan.
  state = backToTending(act(state, { type: 'endFocus', at }), at);
  if (state.banked === null) return { state, at, session: true, breather: false, stopped: false };
  state = act(state, { type: 'takeBreather', at });
  at += state.breather!.length * 1000;
  state = walk(state, at);
  if (state.clock! < at) return { state, at: state.clock!, session: true, breather: false, stopped: true };
  return { state: backToTending(state, at), at, session: true, breather: true, stopped: false };
}
