/**
 * The plain player's cycle (spec 03 to spec 05, Pace runner): a session, its
 * breather, and tending. The pace run plays it, and so does each copy the
 * plain player plays forward before it buys (`buy.ts`).
 */
import { apply, bestComb, depositReadout, isSession, leverReadout, offerOf, permits, queuedWith, type Action, type BuildingKind, type GameState, type Planet } from '../engine/engine';
import { toNumber } from '../engine/num';
import { drawBeeline } from './beeline';

/** One focus session of the plain player: 50 minutes unless the run asks another length (`npm run pace -- --minutes N`), fully visible (all trusted). */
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

/**
 * The deposit whose comb the plain player raises next (spec 09, The plain
 * player): of the combs its panel's deposit rows offer (`depositReadout`),
 * the one that gains the most honey now; null while none gains any.
 */
export function combFor(state: GameState): string | null {
  const best = bestComb(depositReadout(state).map((row) => row.best));
  return best !== null && best.may && best.gain > 0 ? best.key : null;
}

/**
 * The plain player's tending before it buys (spec 09, The plain player): it
 * draws its beeline to a waking demon. Its training queue stays empty: a
 * hive soon has more bees than its buildings have room for, and nurses first
 * took no shell sooner (#521).
 */
export function tend(state: GameState, at: number): GameState {
  return drawBeeline(state, at);
}

/** The combs the plain player raises, once its honey is spent (`buyLevels`): one after another, while one gains honey now (`combFor`). */
export function raiseCombs(state: GameState, at: number): GameState {
  for (let cell = combFor(state); cell !== null; cell = combFor(state)) state = act(state, { type: 'raiseComb', cell, at });
  return state;
}

/** The research the plain player queues (spec 09, The plain player): a pair's first, and its second where the building may have both, then the buildings' boosts, the buildings in the order it raises them in. */
export function queueResearch(state: GameState, at: number): GameState {
  const rows = purchases(state).flatMap(({ what }) => offerOf(state, what) ?? []);
  const wanted = [...[0, 1].flatMap((nth) => rows.filter((r) => nth === 0 || r.both).map((r) => r.pair[nth]!.ability)), ...rows.map((r) => r.kind)];
  for (const id of wanted) {
    const intent = { type: 'setResearch', queue: queuedWith(state, id) } as const;
    if (permits(state, intent) === true) state = act(state, { ...intent, at });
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

/** Each building's next level (`leverReadout`), the armoury first, then the shrine and the chandlery: with every price alike, an attempt takes ground from its first session, and where the shell sends surges it keeps it on a first ground with room for three buildings. */
export function purchases(state: GameState): Purchase[] {
  const at = state.clock!;
  const rows = leverReadout(state).map(({ kind, price, affordable }): Purchase => ({ what: kind, price: toNumber(price), affordable, action: { type: 'raise', building: kind, at } }));
  const first = (what: BuildingKind): number => (what === 'armoury' ? 0 : what === 'shrine' ? 1 : what === 'chandlery' ? 2 : 3);
  return rows.sort((a, b) => first(a.what) - first(b.what));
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

/**
 * The planets the plain player gives its sessions to, in turn: ☉ first and
 * the rest in Tree order (spec 07, Settled; ADR 0005; spec 10, part 1). ☉
 * levels from all of it, every other planet from about a seventh.
 */
export const ROTATION: readonly Planet[] = ['Sun', 'Saturn', 'Jupiter', 'Mars', 'Venus', 'Mercury', 'Moon'];

/** The planet the plain player's next session is given to: the seven in turn, by the sessions played so far. */
export const nextPlanet = (state: GameState): Planet => ROTATION[state.history.filter(isSession).length % ROTATION.length]!;

/**
 * From tending at `at`: a session of `minutes` given to the next planet in turn,
 * ended at its plan, the way back to tending (`backToTending`), then the
 * banked breather in full and the way back again. Each stretch is played by
 * `walk`; when one stops short, so does the cycle.
 */
export function sessionAndBreather(state: GameState, at: number, walk: Walk, minutes = FOCUS_MINUTES): Cycled {
  state = act(state, { type: 'beginFocus', planet: nextPlanet(state), habit: null, minutes, at });
  at += minutes * 60 * 1000;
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
