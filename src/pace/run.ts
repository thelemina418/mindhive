/**
 * The pace runner (ADR 0005, progression-map.md): a headless scripted plain
 * player whose milestones are timed in credited hours against the
 * progression map's targets. It is consulted, never a gate on commits.
 */
import { advanceTo, apply, frontWord, honeyRate, initialState, type Action, type GameState } from '../engine/engine';
import { findGaps, type Gap } from './gaps';

/** One focus session of the plain player: 50 minutes, fully visible (all trusted). */
export const FOCUS_MINUTES = 50;
/** Wall-clock time the player spends tending. Tending is frozen, so it only moves the clock. */
export const TENDING_SECONDS = 5 * 60;
/**
 * How often the runner reads the game while it plays, in wall-clock ms. A
 * stretch in which ground changed hands is read again second by second, so
 * milestones and changes of hands are timed to the step.
 */
const LOOK_MS = 60 * 1000;

/** A milestone: a named moment in the progression, with its target from progression-map.md (`—` when it sets none). */
export interface Milestone {
  readonly id: string;
  readonly label: string;
  readonly target: string;
  readonly reached: (state: GameState) => boolean;
}

/** The milestones the runner times (spec 02, Pace runner). */
export const MILESTONES: readonly Milestone[] = [
  { id: 'first-ground', label: 'First ground taken', target: 'under 10 minutes', reached: (s) => s.hive.gained !== null },
  { id: 'first-stall', label: 'The front first stalls', target: 'reported', reached: (s) => frontWord(s) === 'Stalled' },
];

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
  /** How many times a cell changed hands in each credited hour, by hour from 0 (a breather's count goes to the hour it follows). */
  readonly changes: readonly number[];
  /** Whether honey per second was ever 0 when the runner read it. */
  readonly honeyZero: boolean;
}

/** Applies `action`, throwing when the engine refuses it: the plain player only plays what it may. */
function act(state: GameState, action: Action): GameState {
  const next = apply(state, action);
  if (next === state) throw new Error(`pace: ${action.type} refused`);
  return next;
}

/** The plain player's tending: nothing to decide yet but the next session. */
const tend = (state: GameState): GameState => state;

/** How many cells are on another side in `b` than in `a`. */
function sidesChanged(a: GameState, b: GameState): number {
  let n = 0;
  for (const [key, cell] of Object.entries(b.map.cells)) if (a.map.cells[key]?.side !== cell.side) n++;
  return n;
}

/**
 * Plays the plain player for `hours` credited hours: a 50-minute session,
 * ended at its plan, on its habits in rotation (none for a player with no habits), the report
 * dismissed, the banked breather taken in full, then tending, timing each
 * milestone as it is first reached and counting each change of hands.
 */
export function runPace(hours: number, start: GameState = initialState()): PaceReport {
  let at = 0;
  let state = advanceTo(start, at);
  const reached: ReachedMilestone[] = [];
  const changes: number[] = [];
  let sessions = 0;
  let breathers = 0;
  let tendingChanged = false;
  let honeyZero = false;
  const note = () => {
    for (const m of MILESTONES) {
      if (!reached.some((r) => r.id === m.id) && m.reached(state)) reached.push({ id: m.id, label: m.label, target: m.target, hours: state.credited / 3600 });
    }
  };
  /** Moves `state` to `to`, as one `advanceTo` would, reading it on the way. */
  const walk = (to: number) => {
    for (let t = state.clock!; t < to; ) {
      const next = Math.min(to, t + LOOK_MS);
      const after = advanceTo(state, next);
      if (after.hive.gained === state.hive.gained && after.hive.lost === state.hive.lost) state = after;
      else {
        for (let s = t; s < next; ) {
          s = Math.min(next, s + 1000);
          const step = advanceTo(state, s);
          const moved = sidesChanged(state, step);
          if (moved > 0) {
            const hour = Math.floor(step.credited / 3600);
            changes[hour] = (changes[hour] ?? 0) + moved;
          }
          state = step;
          note();
        }
      }
      if (honeyRate(state).lte(0)) honeyZero = true;
      note();
      t = next;
    }
  };
  while (state.credited < hours * 3600) {
    const habits = state.habits.filter((h) => !h.archived);
    const habit = habits.length ? habits[sessions % habits.length]!.id : null;
    state = act(state, { type: 'beginFocus', habit, minutes: FOCUS_MINUTES, at });
    at += FOCUS_MINUTES * 60 * 1000;
    walk(at);
    // Overrun is on by default: the plain player ends its session at the plan.
    state = act(state, { type: 'endFocus', at });
    sessions++;
    note();
    if (state.report) state = act(state, { type: 'dismiss', at });
    if (state.banked !== null) {
      state = act(state, { type: 'takeBreather', at });
      at += state.breather!.length * 1000;
      walk(at);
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
  const counted = Array.from({ length: Math.ceil(credited) }, (_, i) => changes[i] ?? 0);
  return { hours, credited, sessions, breathers, reached, gaps: findGaps(reached, credited), tendingChanged, changes: counted, honeyZero };
}
