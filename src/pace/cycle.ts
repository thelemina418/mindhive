/**
 * The plain player's cycle (spec 03 to spec 05, Pace runner): a session, its
 * breather, and tending. The pace run plays it, and so does each copy the
 * plain player plays forward before it buys (`buy.ts`).
 */
import { allowance, apply, grantableKinds, holdsNurses, isSession, kindsHeld, points, pointsUsed, strengthReadout, type Action, type BuildingKind, type GameState, type StrengthKind } from '../engine/engine';
import { siteFor } from './sites';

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

/**
 * The plain player's tending (spec 04, Pace targets): it keeps default orders
 * until ♃ grants the nurse (`NURSE_SHARE`), and moves each fort to the cell
 * `siteFor` gives a fort once that fort is taken away (the free hive front
 * cell where push back is hardest), when that isn't the fort's own. Its
 * sites are marked as each session begins (`markSites`), after its buying.
 * Returns the state and whether a fort moved.
 */
export function tend(state: GameState, at: number): { state: GameState; moved: boolean } {
  // The nurse (spec 07, The kinds and the caste): a share of 10% once ♃ grants it.
  if (holdsNurses(state) && state.orders.nurses === 0) state = act(state, { type: 'setNurses', nurses: NURSE_SHARE, at });
  let moved = false;
  for (const [from, kind] of Object.entries(state.buildings)) {
    if (kind !== 'fort') continue;
    const away = Object.fromEntries(Object.entries(state.buildings).filter(([key]) => key !== from));
    const to = siteFor({ ...state, buildings: away }, 'fort');
    if (to === null || to === from) continue;
    state = act(state, { type: 'moveBuilding', from, to, at });
    moved = true;
  }
  return { state, moved };
}

/**
 * The plain player's own list of kinds (spec 04, Placement and sites, The
 * plain player; spec 07, The kinds): the build plan's old default `comb ·
 * fort · comb`, with the spur after the first comb once ♂ grants it, and the
 * nectary before the spur once ♀ does (`comb · nectary · spur · fort ·
 * comb`); a kind a vow forbids (Unwalled's fort) passed over.
 */
export function buildList(state: GameState): BuildingKind[] {
  const held = kindsHeld(state);
  const granted = grantableKinds().filter((kind) => held.includes(kind)).reverse();
  return (['comb', ...granted, 'fort', 'comb'] as BuildingKind[]).filter((kind) => permitsKind(state, kind));
}

/** Whether a vow leaves `kind` placeable at all. */
const permitsKind = (state: GameState, kind: BuildingKind): boolean => kind !== 'fort' || !state.vows.includes('unwalled');

/**
 * The plain player's sites (spec 04, Placement and sites, The plain player),
 * marked in tending as a session begins: the list's next kinds in turn (the
 * buildings standing and sites marked so far say where in it the player is),
 * each at the cell its rule chooses on held ground (`siteFor`), as far as
 * the allowance's free points go. Each stands at once where the honey
 * covers it, and the hive raises the rest during the session.
 */
export function markSites(state: GameState, at: number): GameState {
  const list = buildList(state);
  if (list.length === 0) return state;
  const marked = (s: GameState): number => Object.keys(s.buildings).length + Object.keys(s.sites).length;
  let free = allowance(state).total - pointsUsed({ ...state.buildings, ...state.sites });
  for (;;) {
    const kind = list[marked(state) % list.length]!;
    if (points(kind) > free) return state;
    const cell = siteFor(state, kind);
    if (cell === null) return state;
    state = act(state, { type: 'place', kind, cell, at });
    free -= points(kind);
  }
}

/** The plain player's nurse share once ♃ grants the caste (spec 07), in whole percent. */
export const NURSE_SHARE = 10;

/** What a purchase buys: a kind's next level, or the next allowance point. */
export type Bought = StrengthKind | 'point';

/** A purchase on sale: what it buys, its price in honey, whether the honey covers it, and the action that buys it. */
export interface Purchase {
  readonly what: Bought;
  readonly price: number;
  readonly affordable: boolean;
  readonly action: Action;
}

/**
 * What tending may buy now, from `strengthReadout` (spec 05, Engine): each
 * kind's next level, then the next allowance point. Every purchase the
 * readout offers belongs here, so the could-afford count and the plain
 * player's buying see them all.
 */
export function purchases(state: GameState): Purchase[] {
  const at = state.clock!;
  const { kinds, point } = strengthReadout(state);
  return [
    ...kinds.map(({ kind, price, affordable }): Purchase => ({ what: kind, price, affordable, action: { type: 'buyLevel', kind, at } })),
    { what: 'point', price: point.price, affordable: point.affordable, action: { type: 'buyPoint', at } },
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
