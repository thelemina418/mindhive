/**
 * The pace runner (ADR 0005, progression-map.md): a headless scripted plain
 * player whose milestones are timed in credited hours against the
 * progression map's targets. It is consulted, never a gate on commits.
 */
import { advanceTo, apply, initialState, type Action, type GameState } from '../engine/engine';
import { findGaps, type Gap } from './gaps';

/** One focus session of the plain player: 50 minutes, fully visible (all trusted). */
export const FOCUS_MINUTES = 50;
/** Wall-clock time the player spends tending. Tending is frozen, so it only moves the clock. */
export const TENDING_SECONDS = 5 * 60;

/** A milestone: a named moment in the progression, with its target from progression-map.md (`—` when it sets none). */
export interface Milestone {
  readonly id: string;
  readonly label: string;
  readonly target: string;
  readonly reached: (state: GameState) => boolean;
}

/**
 * The milestones the runner times. None until the shell (spec 02) gives the
 * plain player something to reach.
 */
export const MILESTONES: readonly Milestone[] = [];

/** A milestone as reached: its credited hour. */
export interface ReachedMilestone {
  readonly id: string;
  readonly label: string;
  readonly target: string;
  readonly hours: number;
}

export interface PaceReport {
  /** The credited hours the run was asked for. */
  readonly hours: number;
  /** The credited hours it ended at. */
  readonly credited: number;
  readonly sessions: number;
  readonly breathers: number;
  readonly reached: readonly ReachedMilestone[];
  /** Flat stretches longer than the pacing law allows, judged per attempt. */
  readonly gaps: readonly Gap[];
  /** Whether a tending step ever changed the game (it must not: the hive is frozen in tending). */
  readonly tendingChanged: boolean;
}

/** Applies `action`, throwing when the engine refuses it: the plain player only plays what it may. */
function act(state: GameState, action: Action): GameState {
  const next = apply(state, action);
  if (next === state) throw new Error(`pace: ${action.type} refused`);
  return next;
}

/** The plain player's tending: nothing to decide yet but the next session. */
const tend = (state: GameState): GameState => state;

/**
 * Plays the plain player for `hours` credited hours: a 50-minute session,
 * ended at its plan, on its habits in rotation (none for a player with no habits), the report
 * dismissed, the banked breather taken in full, then tending, timing each
 * milestone as it is first reached.
 */
export function runPace(hours: number, start: GameState = initialState()): PaceReport {
  let at = 0;
  let state = advanceTo(start, at);
  const reached: ReachedMilestone[] = [];
  let sessions = 0;
  let breathers = 0;
  let tendingChanged = false;
  const note = () => {
    for (const m of MILESTONES) {
      if (!reached.some((r) => r.id === m.id) && m.reached(state)) reached.push({ id: m.id, label: m.label, target: m.target, hours: state.credited / 3600 });
    }
  };
  while (state.credited < hours * 3600) {
    const habits = state.habits.filter((h) => !h.archived);
    const habit = habits.length ? habits[sessions % habits.length]!.id : null;
    state = act(state, { type: 'beginFocus', habit, minutes: FOCUS_MINUTES, at });
    at += FOCUS_MINUTES * 60 * 1000;
    // Overrun is on by default: the plain player ends its session at the plan.
    state = act(advanceTo(state, at), { type: 'endFocus', at });
    sessions++;
    note();
    if (state.report) state = act(state, { type: 'dismiss', at });
    if (state.banked !== null) {
      state = act(state, { type: 'takeBreather', at });
      at += state.breather!.length * 1000;
      state = advanceTo(state, at);
      breathers++;
      note();
      if (state.report) state = act(state, { type: 'dismiss', at });
    }
    const before = state;
    at += TENDING_SECONDS * 1000;
    state = tend(advanceTo(state, at));
    if (JSON.stringify({ ...state, clock: null }) !== JSON.stringify({ ...before, clock: null })) tendingChanged = true;
  }
  const credited = state.credited / 3600;
  return { hours, credited, sessions, breathers, reached, gaps: findGaps(reached, credited), tendingChanged };
}
