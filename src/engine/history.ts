/**
 * The history (03-cadence.md): ended focus sessions, breathers and swarms as
 * kept, the reports their summaries show, and a breather in progress.
 */
import type { Num } from './num';
import type { CellKey, Planet } from './hive';

/**
 * A breather in progress. Its length is fixed when it is taken, and the whole
 * Tide store then held (`tide`) is scheduled to release at a steady rate over it.
 */
export interface Breather {
  /** Seconds, the Resh bonus included. */
  readonly length: number;
  /** Seconds run so far. */
  readonly elapsed: number;
  /** The Tide scheduled to release over the whole length. */
  readonly tide: Num;
  /** The Tide released so far. */
  readonly released: Num;
  /** Honey made so far, the hive's and the released Tide's. */
  readonly made: Num;
  /** Stages of the Stone filled so far (`stoneProgress`), for the report's `Stone +N%`. */
  readonly stone: number;
}

/** One ended breather, as the history keeps it and the report shows it. `at` is its end (wall-clock ms). */
export interface BreatherEntry {
  readonly kind: 'breather';
  readonly at: number;
  /** Seconds run. */
  readonly seconds: number;
  readonly honey: Num;
  /** Tide released. */
  readonly released: Num;
}

/**
 * A finished breather's result, as the summary shows it: its history entry,
 * `stone`, the stages of the Stone it filled (`stoneProgress`, #52), and
 * `swarmed`, the royal jelly paid when auto-swarm swarmed at its end (absent
 * when it did not, #55).
 */
export interface BreatherReport extends BreatherEntry {
  readonly stone: number;
  readonly swarmed?: Num;
}

/** One ended focus session, as the history keeps it. `at` is its end (wall-clock ms). */
export interface SessionEntry {
  readonly kind: 'session';
  readonly at: number;
  /**
   * When it began (wall-clock ms), for the Almanac's day view. Absent on a
   * session saved before spec 15's day view: its end less its credited time
   * stands in.
   */
  readonly start?: number;
  /** The habit worked, or null for a session with no habit. */
  readonly habit: string | null;
  /**
   * The session's Hour (spec 15, ADR 0012): the planet it levelled, beside ☉.
   * Null for a session saved before the Hour with no habit: only ☉ levelled from it.
   */
  readonly hour: Planet | null;
  /** Credited seconds. */
  readonly credited: number;
  /** Honey made in credited time. */
  readonly honey: Num;
}

/** One swarm, as the history keeps it: when, the royal jelly it paid, and the swarm count it made. */
export interface SwarmEntry {
  readonly kind: 'swarm';
  readonly at: number;
  readonly jelly: Num;
  readonly swarms: number;
}

/** One entry of the history: a focus session, a breather or a swarm. */
export type HistoryEntry = SessionEntry | BreatherEntry | SwarmEntry;

/** Whether a history entry or report is a breather's. */
export const isBreather = (e: HistoryEntry): e is BreatherEntry => e.kind === 'breather';

/** Whether a history entry is a focus session's. */
export const isSession = (e: HistoryEntry): e is SessionEntry => e.kind === 'session';

/**
 * What the end-of-session summary shows: the session, its habit's planet, the
 * breather it banked (seconds, or null) and what it did for conquest (null
 * with no target at its end and nothing conquered).
 */
export interface SessionReport extends SessionEntry {
  readonly planet: Planet;
  /** Stages of the Stone its credited time filled (`stoneProgress`): 0.06 shows as `Stone +6%`. */
  readonly stone: number;
  readonly breather: number | null;
  readonly conquest: SessionConquest | null;
  /** The royal jelly paid when auto-swarm swarmed at the session's end (on Working, for a report owed); absent when it did not. */
  readonly swarmed?: Num;
}

/**
 * A session's conquest: `gained`, the share of the remaining target's
 * resistance it absorbed (0 to 1; 0 with no target left), the cells it
 * `conquered`, in order, and the planets those conquests `unsealed`.
 */
export interface SessionConquest {
  readonly gained: number;
  readonly conquered: readonly CellKey[];
  readonly unsealed: readonly Planet[];
}
