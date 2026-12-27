/**
 * The history: ended focus sessions and breathers as kept, the reports their
 * ends show, and a breather in progress. Real-life progress, never reset
 * (ADR 0002).
 */
import type { Planet } from './planets';
import type { FirstHalf, ReportStart } from './state';

/** A breather in progress. Its length is fixed when it is taken. */
export interface Breather {
  /** Seconds. */
  readonly length: number;
  /** Seconds run so far. */
  readonly elapsed: number;
}

/** One ended breather, as the history keeps it. `at` is its end (wall-clock ms). */
export interface BreatherEntry {
  readonly kind: 'breather';
  readonly at: number;
  /** Seconds run. */
  readonly seconds: number;
}

/** One ended focus session, as the history keeps it. `at` is its end (wall-clock ms). */
export interface SessionEntry {
  readonly kind: 'session';
  readonly at: number;
  /** When it began (wall-clock ms). Absent on some imported sessions: its end less its credited time stands in. */
  readonly start?: number;
  /** Its label, a habit's id, or null for none: set, changed or cleared at any time (ADR 0037). */
  readonly habit: string | null;
  /** The planet it was given to, which its time was credited to beside ☉: never changed, wherever its habit is moved. */
  readonly planet: Planet;
  /** Credited seconds. */
  readonly credited: number;
}

/** One entry of the history: a focus session or a breather. */
export type HistoryEntry = SessionEntry | BreatherEntry;

/** Whether a history entry is a breather's. */
export const isBreather = (e: HistoryEntry): e is BreatherEntry => e.kind === 'breather';

/** Whether a history entry is a focus session's. */
export const isSession = (e: HistoryEntry): e is SessionEntry => e.kind === 'session';

/**
 * A focus session's end as shown: its entry, the breather it banked (seconds, or null), and the hive as it stood when it
 * began (absent on a report from an older save).
 */
export interface SessionReport extends SessionEntry {
  readonly breather: number | null;
  readonly from?: ReportStart;
  readonly half?: FirstHalf;
}

/** A breather's end as shown: its entry, and the hive as it stood when it was taken (absent on a report from an older save). */
export interface BreatherReport extends BreatherEntry {
  readonly from?: ReportStart;
  readonly half?: FirstHalf;
}
