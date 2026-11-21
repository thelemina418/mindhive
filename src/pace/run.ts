import { advance, apply, initialState, type GameState } from '../engine/engine';
import { findGaps, type Gap } from './gaps';

/** One flow session of the scripted player: 50 minutes, fully visible (all trusted). */
export const FLOW_SECONDS = 50 * 60;
/** Wall-clock time the player spends tending. Tending is frozen, so it only moves `at`. */
export const TENDING_SECONDS = 5 * 60;

/**
 * A milestone detector: a named moment in the progression with its target from
 * progression-map.md (free text, e.g. `8–10h`, or `—` when the map sets none).
 */
export interface Milestone {
  readonly id: string;
  readonly label: string;
  readonly target: string;
  readonly reached: (state: GameState) => boolean;
}

/**
 * A tending move the scripted player makes between sessions. It must change
 * the game only through `apply` (actions stamped with `at`, wall-clock ms).
 */
export interface Strategy {
  readonly id: string;
  readonly tend: (state: GameState, at: number) => GameState;
}

export interface PaceOptions {
  /** Span of credited hours to play. */
  readonly hours: number;
  readonly milestones: readonly Milestone[];
  /** Run in order, each once per tending step. */
  readonly strategies: readonly Strategy[];
}

export interface ReachedMilestone {
  readonly id: string;
  readonly label: string;
  readonly target: string;
  /** Credited hours at which it was first reached. */
  readonly hours: number;
}

export interface PaceReport {
  readonly reached: readonly ReachedMilestone[];
  readonly unreached: readonly Omit<ReachedMilestone, 'hours'>[];
  readonly gaps: readonly Gap[];
  readonly cycles: number;
  /** Credited hours when the run stopped. */
  readonly endHours: number;
  readonly state: GameState;
}

/**
 * Plays the scripted reasonable player through the engine's `apply` and
 * `advance` until `hours` credited hours: each cycle is a flow session, a
 * breather, then the tending strategies. Milestones are checked after every
 * phase.
 */
export function runPace({ hours, milestones, strategies }: PaceOptions): PaceReport {
  // The scripted player works on one habit, attuned to ☉.
  let state = apply(initialState(), { type: 'createHabit', name: 'Writing', planet: 'Sun', at: 0 });
  let at = 0;
  let cycles = 0;
  const reached: ReachedMilestone[] = [];
  const pending = new Set(milestones);

  const check = () => {
    for (const m of [...pending]) {
      if (!m.reached(state)) continue;
      pending.delete(m);
      reached.push({ id: m.id, label: m.label, target: m.target, hours: state.credited / 3600 });
    }
  };

  while (state.credited < hours * 3600) {
    const before = state.credited;

    state = apply(state, { type: 'beginFlow', habit: state.habits[0]!.id, minutes: FLOW_SECONDS / 60, at });
    state = advance(state, FLOW_SECONDS, 'flow');
    at += FLOW_SECONDS * 1000;
    state = apply(state, { type: 'endFlow', at });
    if (state.honesty) state = apply(state, { type: 'answerHonesty', working: true, at });
    check();

    // The scripted player takes the breather the session banked and lets it run out.
    state = apply(state, { type: 'takeBreather', at });
    if (state.breather) {
      const { length } = state.breather;
      state = advance(state, length, 'breather');
      at += length * 1000;
      state = apply(state, { type: 'endBreather', at });
    }
    check();

    for (const s of strategies) state = s.tend(state, at);
    at += TENDING_SECONDS * 1000;
    check();

    cycles++;
    if (state.credited <= before) throw new Error('Pace runner: a cycle credited no time');
  }

  const endHours = state.credited / 3600;
  return {
    reached,
    unreached: [...pending].map(({ id, label, target }) => ({ id, label, target })),
    gaps: findGaps(reached, endHours),
    cycles,
    endHours,
    state,
  };
}
