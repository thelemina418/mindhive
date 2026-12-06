/**
 * The pace runner (ADR 0005, progression-map.md): a headless scripted plain
 * player whose milestones are timed in credited hours against the
 * progression map's targets. It is consulted, never a gate on commits.
 */
import { advance, advanceTo, apply, deploySite, frontWord, heldGround, honeyRate, initialState, type Action, type GameState } from '../engine/engine';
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

/** Buildings deployed in all. */
const deployments = (s: GameState): number => s.hive.deployed.comb + s.hive.deployed.fort;

/** The milestones the runner times (spec 02 and spec 04, Pace runner). */
export const MILESTONES: readonly Milestone[] = [
  { id: 'first-ground', label: 'First ground taken', target: 'under 10 minutes', reached: (s) => s.hive.gained !== null },
  { id: 'first-stall', label: 'The front first stalls', target: 'reported', reached: (s) => frontWord(s) === 'Stalled' },
  { id: 'first-deployment', label: 'First deployment', target: 'within the first session', reached: (s) => deployments(s) > 0 },
  {
    id: 'first-deposit',
    label: 'First deposit taken',
    target: 'within the first session',
    reached: (s) => Object.values(s.map.cells).some((c) => c.side === 'hive' && c.yield > 1),
  },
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
  /** Whether tending ever changed the game: the plain player's 5 minutes of it, or `advance(s, 3600, 'tending')` (it must not: the hive is frozen in tending). */
  readonly tendingChanged: boolean;
  /** How many times a cell changed hands in each credited hour, by hour from 0 (a breather's count goes to the hour it follows). */
  readonly changes: readonly number[];
  /** Whether honey per second was ever 0 when the runner read it. */
  readonly honeyZero: boolean;
  /** The cells the hive held at each whole credited hour, by hour from 0. */
  readonly ground: readonly number[];
  /** In each credited hour, by hour from 0, the tendings in which the plain player's move changed a fort's cell (spec 04, Guardrails). */
  readonly fortMoves: readonly number[];
  /** The game as the run left it. */
  readonly state: GameState;
}

/** The plain player's habits, made before its first session and worked in turn: ☉, then ☽ (ADR 0013). */
export const HABITS = [
  { name: 'Writing', planet: 'Sun' },
  { name: 'Reading', planet: 'Moon' },
] as const;

/** Applies `action`, throwing when the engine refuses it: the plain player only plays what it may. */
function act(state: GameState, action: Action): GameState {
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
 * and the default plan, and moves each fort to the cell `deploySite` gives a
 * fort once that fort is taken away (the free hive front cell where push back
 * is hardest), when that isn't the fort's own. Returns the state and whether
 * a fort moved.
 */
export function tend(state: GameState, at: number): { state: GameState; moved: boolean } {
  let moved = false;
  for (const [from, kind] of Object.entries(state.buildings)) {
    if (kind !== 'fort') continue;
    const away = Object.fromEntries(Object.entries(state.buildings).filter(([key]) => key !== from));
    const to = deploySite({ ...state, buildings: away }, 'fort');
    if (to === null || to === from) continue;
    state = act(state, { type: 'moveBuilding', from, to, at });
    moved = true;
  }
  return { state, moved };
}

/** How many cells are on another side in `b` than in `a`. */
function sidesChanged(a: GameState, b: GameState): number {
  let n = 0;
  for (const [key, cell] of Object.entries(b.map.cells)) if (a.map.cells[key]?.side !== cell.side) n++;
  return n;
}

/**
 * Plays the plain player for `hours` credited hours (spec 03, Pace runner):
 * it makes its habits (`HABITS`), then plays a 50-minute session, ended at its
 * plan, on its habits in rotation, goes back to tending (`backToTending`),
 * takes the banked breather in full and goes back again, then tends: it
 * moves its fort (`tend`). It times each milestone as it is first reached, counts each
 * change of hands, and reads the ground held at each whole credited hour.
 */
export function runPace(hours: number, start: GameState = initialState()): PaceReport {
  let at = 0;
  let state = advanceTo(start, at);
  for (const { name, planet } of HABITS) {
    if (!state.habits.some((h) => !h.archived && h.planet === planet)) state = act(state, { type: 'createHabit', name, planet, at });
  }
  const reached: ReachedMilestone[] = [];
  const changes: number[] = [];
  let sessions = 0;
  let breathers = 0;
  let tendingChanged = false;
  let honeyZero = false;
  const ground = [heldGround(state)];
  const fortMoves: number[] = [];
  const note = () => {
    for (const m of MILESTONES) {
      if (!reached.some((r) => r.id === m.id) && m.reached(state)) reached.push({ id: m.id, label: m.label, target: m.target, hours: state.credited / 3600 });
    }
  };
  /** Moves `state` to `to`, as one `advanceTo` would, reading it on the way. */
  const walk = (to: number) => {
    for (let t = state.clock!; t < to; ) {
      // In focus credited time runs with the clock, so a step stops at the next whole credited hour to read the ground there.
      const toHour = state.session.mode === 'focus' && state.credited < ground.length * 3600 ? (ground.length * 3600 - state.credited) * 1000 : Infinity;
      const next = Math.min(to, t + LOOK_MS, t + toHour);
      const after = advanceTo(state, next);
      if (after.hive.gained === state.hive.gained && after.hive.lost === state.hive.lost && deployments(after) === deployments(state)) state = after;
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
      if (state.credited >= ground.length * 3600) ground.push(heldGround(state));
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
    state = backToTending(state, at);
    if (state.banked !== null) {
      state = act(state, { type: 'takeBreather', at });
      at += state.breather!.length * 1000;
      walk(at);
      breathers++;
      note();
      state = backToTending(state, at);
    }
    const before = state;
    // An hour of tending passed straight through the engine leaves the hive exactly as it was (spec 03, Acceptance).
    if (JSON.stringify(advance(state, 3600, 'tending')) !== JSON.stringify(state)) tendingChanged = true;
    at += TENDING_SECONDS * 1000;
    state = advanceTo(state, at);
    // The 5 minutes of tending are judged before the plain player's own move, which is a decision, not the hive playing.
    if (JSON.stringify({ ...state, clock: null }) !== JSON.stringify({ ...before, clock: null })) tendingChanged = true;
    const tended = tend(state, at);
    state = tended.state;
    if (tended.moved) {
      const hour = Math.floor(state.credited / 3600);
      fortMoves[hour] = (fortMoves[hour] ?? 0) + 1;
    }
  }
  const credited = state.credited / 3600;
  const byHour = (counts: readonly number[]) => Array.from({ length: Math.ceil(credited) }, (_, i) => counts[i] ?? 0);
  return { hours, credited, sessions, breathers, reached, gaps: findGaps(reached, credited), tendingChanged, changes: byHour(changes), honeyZero, ground, fortMoves: byHour(fortMoves), state };
}
