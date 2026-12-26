/**
 * The player's part of the game state (spec 01, spec 03): the phase of play,
 * habits, the Plan, away time and the session running. Types and constants
 * only; `state.ts` re-exports them.
 */
import type { Planet } from './planets';
import type { HandChange, ReportStart } from './hive-state';
import type { ShellId } from './shells';

/** The phase of play: the hive plays in focus and breathers, and is frozen in tending. */
export type Mode = 'focus' | 'breather' | 'tending';

/**
 * A real-world practice: a name, its attuned planet, and whether it is
 * archived. An archived habit leaves the plan sheet and the Almanac's rows but
 * keeps its history and planet time (ADR 0002), and can be restored.
 */
export interface Habit {
  readonly id: string;
  readonly name: string;
  readonly planet: Planet;
  readonly archived: boolean;
}

/** A focus length: minutes, or untimed. */
export type Length = number | 'untimed';

/** The Plan (GLOSSARY.md): the habit and length the next focus session uses, kept between sessions. */
export interface Plan {
  /** A habit id, or null for none (or not yet chosen). */
  readonly habit: string | null;
  /** The length, or null while none has been chosen. */
  readonly length: Length | null;
}

/**
 * Away time: focus seconds held for the honesty report, and each planet's
 * share of them beside ☉ (whose share is all of them).
 */
export interface Away {
  readonly seconds: number;
  readonly planets: Readonly<Partial<Record<Planet, number>>>;
}

export const NONE_AWAY: Away = { seconds: 0, planets: {} };

/**
 * What the player is doing now, and since when (wall-clock ms). A focus
 * session records its habit and planned length in minutes (null for an
 * untimed session, and outside focus), its trusted seconds (already
 * credited), its provisional seconds (hidden, held for the honesty report),
 * an untimed session's current hidden stretch, and whether it is paused (a
 * paused session passes no time).
 */
export interface Session {
  readonly mode: Mode;
  readonly since: number | null;
  readonly habit: string | null;
  readonly minutes: number | null;
  readonly trusted: number;
  readonly provisional: Away;
  /**
   * An untimed session's current hidden stretch, held until it is known
   * whether it lasts past `TUNING.awayStretch`: then all of it joins the
   * provisional time; shown or ended sooner, it is trusted.
   */
  readonly stretch: Away;
  readonly paused: boolean;
  /** The hive as it stood when the focus session began or the breather was taken, or as it arrived on a shell it swarmed to since; null in tending, and in a session from an older save. */
  readonly from: ReportStart | null;
  /** The half played on a shell that fell with another marked, when the hive swarmed by itself during it (spec 06, Between shells: The return report). */
  readonly half?: FirstHalf;
}

/**
 * The first half of a session or breather in which the hive swarmed by
 * itself: the shell that fell, its defeat's place in `ladder.defeats`, and
 * the hive as it stood at the half's start and at the fall, and the cells
 * that changed hands between them, for the ticks of the session's line
 * (absent from a half an older save kept).
 */
export interface FirstHalf {
  readonly shell: ShellId;
  readonly defeat: number;
  readonly from: ReportStart;
  readonly to: ReportStart;
  readonly changes?: readonly HandChange[];
}

export const session = (mode: Mode, since: number | null, habit: string | null = null, minutes: number | null = null, from: ReportStart | null = null): Session => ({
  mode,
  since,
  habit,
  minutes,
  trusted: 0,
  provisional: NONE_AWAY,
  stretch: NONE_AWAY,
  paused: false,
  from,
});
