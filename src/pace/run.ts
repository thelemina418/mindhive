import { advanceTo, apply, FIRST_SEED, hourPlanets, initialState, levelThreshold, planetLevel, type GameState, type Planet, type Tithe } from '../engine/engine';
import { findGaps, type Gap } from './gaps';
import { citrinitasFrom } from './checks';
import { swarmHours, tendingRecord, type TendingRecord } from './tendings';

/** One focus session of the scripted player: 50 minutes, fully visible (all trusted). */
export const FOCUS_SECONDS = 50 * 60;
/** Wall-clock time the player spends tending. Tending is frozen, so it only moves `at`. */
export const TENDING_SECONDS = 5 * 60;

/** A span of credited hours, either end open. */
export interface Window {
  readonly min?: number;
  readonly max?: number;
}

/**
 * A milestone detector: a named moment in the progression with its target from
 * progression-map.md (free text, e.g. `8–10h`, or `—` when the map sets none).
 */
export interface Milestone {
  readonly id: string;
  readonly label: string;
  readonly target: string;
  /**
   * The target as a window in credited hours, for the grid's flags (#144):
   * set where `target` is a range or a bound, or an approximate target whose
   * tolerance ADR 0005 or docs/build-log.md records; absent otherwise.
   */
  readonly window?: Window;
  /** Recorded with the hive it fell in (`ReachedMilestone.hive`). */
  readonly inHive?: boolean;
  /**
   * Recurs in every hive (#34): recorded once in each hive it is reached in,
   * with that hive, not only the first time in the run.
   */
  readonly recurs?: boolean;
  /**
   * A counted milestone (#62, the Stones of Multiplicatio): recorded once for
   * each new value of `count`, from `from` on, as `<id>-<n>`, `<label> <n>`,
   * with the hive it fell in and marked as recurring, so the report shows
   * each one's hours. `reached` is not read.
   */
  readonly counted?: { readonly from: number; readonly count: (state: GameState) => number };
  readonly reached: (state: GameState) => boolean;
}

/**
 * A tending move the scripted player makes between sessions. It must change
 * the game only through `apply` (actions stamped with `at`, wall-clock ms).
 * `previous` is the state the last tending ended with, so a move can read
 * what the whole cycle since did; null at the opening tending, and left
 * out by a caller with no run behind it.
 */
export interface TendingMove {
  readonly id: string;
  readonly tend: (state: GameState, at: number, previous?: GameState | null) => GameState;
}

/** A scripted player: the tending moves it makes, in order, at every tending. */
export type Player = readonly TendingMove[];

/**
 * Which habits the player works (spec 14): `rotate`, its ☉ habit (ADR 0013)
 * then every other in turn; or `one`, its first habit only, every session.
 */
export type HabitRotation = 'rotate' | 'one';

/**
 * How the player picks each session's Hour (spec 15, ADR 0012): `habit`, its
 * habit's planet (none for a ☉ habit's session, so only ☉ levels, as
 * before the Hour); or `nearest`, greedily the planet nearest its next level
 * (`nearestHour`).
 */
export type HourRule = 'habit' | 'nearest';

/**
 * The planet that may be an Hour nearest its next level, in credited hours:
 * each level brings allowance, and the variety levels a variety, so it is the
 * nearest next allowance or variety. A tie goes to the planet unsealed first.
 */
export function nearestHour(state: GameState): Planet {
  const toNext = (p: Planet) => {
    const seconds = state.planetTime[p] ?? 0;
    return levelThreshold(planetLevel(seconds, p) + 1, p) * 3600 - seconds;
  };
  return hourPlanets(state).reduce((best, p) => (toNext(p) < toNext(best) ? p : best));
}

export interface PaceOptions {
  /** Span of credited hours to play. */
  readonly hours: number;
  /** Which habits it works; `rotate` by default. */
  readonly rotation?: HabitRotation;
  /** How it picks each session's Hour; `habit` by default, the plain player's. */
  readonly hour?: HourRule;
  readonly milestones: readonly Milestone[];
  /** The scripted player: its tending moves, run in order once per tending. */
  readonly player: Player;
  /** The seed the hive is laid out from; the first seed by default. */
  readonly seed?: number;
  /**
   * The tithe set in the opening tending and never changed; Light by default,
   * the plain player's, which every pace pin is read at (spec 12).
   */
  readonly tithe?: Tithe;
  /**
   * Stops the run early, at the first cycle's end where it holds, for a
   * caller whose question is settled before `hours` (the searching guard, #63).
   */
  readonly until?: (state: GameState) => boolean;
}

export interface ReachedMilestone {
  readonly id: string;
  readonly label: string;
  readonly target: string;
  /** Credited hours at which it was first reached (in its hive, for a milestone that `recurs`). */
  readonly hours: number;
  /** The hive it fell in, the first hive being 1; only for a milestone marked `inHive` or `recurs`. */
  readonly hive?: number;
  /** A record of a milestone that `recurs`, one of one per hive. */
  readonly recurs?: true;
}

export interface PaceReport {
  readonly reached: readonly ReachedMilestone[];
  readonly unreached: readonly Omit<ReachedMilestone, 'hours'>[];
  readonly gaps: readonly Gap[];
  /** Each tending, in order, as the report's checks read it. */
  readonly tendings: readonly TendingRecord[];
  readonly cycles: number;
  /** Credited hours when the run stopped. */
  readonly endHours: number;
  readonly state: GameState;
}

/**
 * Plays the scripted reasonable player through the engine's `apply` and
 * `advanceTo` until `hours` credited hours. The player keeps one habit per
 * planet (ADR 0011): it starts with one attuned to ☽ and, rotating, one to ☉
 * (ADR 0013), and works in turn its ☉ habit (with no Hour, so it levels ☉
 * alone, as its no-habit session did before) then every other habit, with
 * any a tending move adds (♄'s, #30) after them; with `rotation` `one`, it
 * works its first habit alone (spec 14's searching player). Each session's Hour follows `hour` (spec 15). Each cycle is a
 * 50-minute focus session run to its planned end (honesty, if owed, answered
 * Working), the breather it banked run to the end the engine set, then the
 * player's tending moves; they also run once before the first session,
 * as a new game opens in tending. Milestones are checked after every phase; one that
 * `recurs` is recorded once in each hive it is reached in.
 */
export function runPace({ hours, milestones, player, seed = FIRST_SEED, tithe = 'Light', until, rotation = 'rotate', hour = 'habit' }: PaceOptions): PaceReport {
  let at = 0;
  let state = apply(advanceTo(initialState(seed), at), { type: 'setTithe', tithe, at });
  state = apply(state, { type: 'createHabit', name: 'Reading', planet: 'Moon', at });
  if (rotation === 'rotate') state = apply(state, { type: 'createHabit', name: 'Writing', planet: 'Sun', at });
  let cycles = 0;
  const reached: ReachedMilestone[] = [];
  const pending = new Set(milestones.filter((m) => !m.recurs && !m.counted));
  const recurring = milestones.filter((m) => m.recurs && !m.counted);
  const counted = milestones.filter((m) => m.counted);
  /** The last count each counted milestone has been recorded to. */
  const countedTo = new Map<Milestone, number>(counted.map((m) => [m, m.counted!.from - 1]));
  /** The hives each recurring milestone has been recorded in. */
  const recordedIn = new Map<Milestone, Set<number>>(recurring.map((m) => [m, new Set()]));

  const record = (m: Milestone, hive?: number, n?: number) =>
    reached.push({
      id: n === undefined ? m.id : `${m.id}-${n}`,
      label: n === undefined ? m.label : `${m.label} ${n}`,
      target: m.target,
      hours: state.credited / 3600,
      ...(hive === undefined ? {} : { hive }),
      ...(m.recurs || n !== undefined ? { recurs: true as const } : {}),
    });
  const check = () => {
    const hive = state.swarms + 1;
    for (const m of [...pending]) {
      if (!m.reached(state)) continue;
      pending.delete(m);
      record(m, m.inHive ? hive : undefined);
    }
    for (const m of recurring) {
      const hives = recordedIn.get(m)!;
      if (hives.has(hive) || !m.reached(state)) continue;
      hives.add(hive);
      record(m, hive);
    }
    for (const m of counted) {
      const count = m.counted!.count(state);
      for (let n = countedTo.get(m)! + 1; n <= count; n++) record(m, hive, n);
      countedTo.set(m, Math.max(countedTo.get(m)!, count));
    }
  };
  const tendings: TendingRecord[] = [];
  let previous: GameState | null = null;
  const tend = () => {
    const before = state;
    for (const move of player) state = move.tend(state, at, previous);
    previous = state;
    tendings.push(tendingRecord(before, state));
    at += TENDING_SECONDS * 1000;
    state = advanceTo(state, at);
    check();
  };

  // A new game opens in tending with the opening allowance: the player lays it
  // out (and sets a target) before the first session, so it is not run empty.
  tend();

  while (state.credited < hours * 3600) {
    const before = state.credited;

    // ☉'s habit, then every other in turn, including any a tending move attuned (♄'s, #30); or the first habit alone.
    const sun = state.habits.filter((h) => h.planet === 'Sun');
    const turns = rotation === 'one' ? [state.habits[0]!.id] : [...sun, ...state.habits.filter((h) => h.planet !== 'Sun')].map((h) => h.id);
    const habit = turns[cycles % turns.length]!;
    // ☉ is never an Hour (ADR 0012), so its habit's session levels ☉ alone.
    const planet = state.habits.find((h) => h.id === habit)?.planet;
    const levels = hour === 'nearest' ? nearestHour(state) : planet && planet !== 'Sun' ? planet : null;
    state = apply(state, { type: 'beginFocus', habit, minutes: FOCUS_SECONDS / 60, hour: levels, at });
    at += FOCUS_SECONDS * 1000;
    // The player ends at the plan: with Overrun on, the session would run on past it.
    state = apply(advanceTo(state, at), { type: 'endFocus', at });
    if (state.honesty) state = apply(state, { type: 'answerHonesty', working: true, at });
    check();

    // The scripted player takes the breather the session banked and lets it run out.
    state = apply(state, { type: 'takeBreather', at });
    if (state.breather) {
      // Whole milliseconds: a fractional clock can leave the next focus session a rounding step short of its end.
      at += Math.ceil(state.breather.length * 1000);
      state = advanceTo(state, at);
    }
    check();

    tend();

    cycles++;
    // Credited time is focus time only: breathers and tending credit nothing.
    if (state.credited <= before) throw new Error('Pace runner: a cycle credited no focus time');
    if (until?.(state)) break;
  }

  const endHours = state.credited / 3600;
  return {
    reached,
    unreached: [
      ...milestones.filter((m) => pending.has(m) || recordedIn.get(m)?.size === 0).map(({ id, label, target }) => ({ id, label, target })),
      ...counted
        .filter((m) => countedTo.get(m)! < m.counted!.from)
        .map(({ id, label, target, counted: c }) => ({ id: `${id}-${c!.from}`, label: `${label} ${c!.from}`, target })),
    ],
    gaps: findGaps(reached, endHours, swarmHours(tendings), citrinitasFrom(reached)),
    tendings,
    cycles,
    endHours,
    state,
  };
}
