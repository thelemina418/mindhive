/**
 * The plain player's cycle (spec 03 to spec 05, Pace runner): a session, its
 * breather, and tending. The pace run plays it, and so does each copy the
 * plain player plays forward before it buys (`buy.ts`).
 */
import { bees, byKey, combAsksOn, freeCell, heldDeposit, apply, isSession, warmth, warmthAt, leverReadout, stopped, TRAINED, trainerOf, type Action, type BuildingKind, type GameState } from '../engine/engine';
import { toNumber } from '../engine/num';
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

/** How many times a comb level's workers the plain player's hive must have before it raises the level (spec 04, Combs). */
export const COMB_SPARE = 4;

/**
 * The held deposit whose comb the plain player raises (spec 04, Combs): the highest yield, then the warmest, ties by key; null with
 * none held.
 */
export function combFor(state: GameState): string | null {
  const heat = warmth(state);
  const cells = state.map.cells;
  return Object.keys(cells).filter((key) => heldDeposit(state, key)).sort((a, b) => cells[b]!.yield - cells[a]!.yield || warmthAt(heat, b) - warmthAt(heat, a) || byKey(a, b))[0] ?? null;
}

/** The plain player's training queue (spec 09, The plain player): nurses alone. All of every caste is wanted, as an attempt begins. */
export const QUEUE = ['nurses'] as const;

/**
 * The plain player's tending before it buys (spec 09, The plain player): it
 * draws its beeline to a waking demon (`drawBeeline`); puts the nurses alone
 * in the training queue; moves a building only when its cell is lost
 * (`moveLost`); and raises one comb level on its deposit (`combFor`) when the
 * hive's workers are at least `COMB_SPARE` × what the level asks.
 */
export function tend(state: GameState, at: number): GameState {
  state = drawBeeline(state, at);
  if (state.orders.queue.join() !== QUEUE.join()) state = act(state, { type: 'setQueue', queue: QUEUE, at });
  state = moveLost(state, at);
  const comb = combFor(state);
  if (comb !== null && bees(state).workers >= COMB_SPARE * combAsksOn(state, comb)) state = act(state, { type: 'raiseComb', cell: comb, at });
  return state;
}

/** `state` with each building that stands on a cell she took moved to where a new one would stand (`freeCell`), as far as there is ground for it. */
export function moveLost(state: GameState, at: number): GameState {
  for (const caste of TRAINED) {
    const building = trainerOf(caste);
    const to = freeCell(state);
    if (to !== null && stopped(state, building)) state = act(state, { type: 'moveBuilding', building, to, at });
  }
  return state;
}

/** A building's level on sale: whose it is, its price in honey, whether the honey covers it, and the action that raises it. */
export interface Purchase {
  readonly what: BuildingKind;
  readonly price: number;
  readonly affordable: boolean;
  readonly action: Action;
}

/** Each building's next level (`leverReadout`), the armoury first: with every price alike, an attempt that starts with one level's honey takes ground from its first session, where one without soldiers takes none. */
export function purchases(state: GameState): Purchase[] {
  const at = state.clock!;
  const rows = leverReadout(state).map(({ kind, price, affordable }): Purchase => ({ what: kind, price: toNumber(price), affordable, action: { type: 'raise', building: kind, at } }));
  return [...rows.filter((r) => r.what === 'armoury'), ...rows.filter((r) => r.what !== 'armoury')];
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
 * From tending at `at`: a 50-minute session on the next habit in rotation,
 * ended at its plan, the way back to tending (`backToTending`), then the
 * banked breather in full and the way back again. Each stretch is played by
 * `walk`; when one stops short, so does the cycle.
 */
export function sessionAndBreather(state: GameState, at: number, walk: Walk): Cycled {
  state = act(state, { type: 'beginFocus', habit: nextHabit(state), minutes: FOCUS_MINUTES, at });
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
