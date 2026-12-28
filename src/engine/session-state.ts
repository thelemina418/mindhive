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
 * An optional label under a planet (ADR 0037): a name, the planet it is under,
 * and whether it is archived. An archived habit is offered no longer, but the
 * sessions it labels keep it (ADR 0002), and it can be restored.
 */
export interface Habit {
  readonly id: string;
  readonly name: string;
  readonly planet: Planet;
  readonly archived: boolean;
}

/** A focus length: minutes, or untimed. */
export type Length = number | 'untimed';

/** The Plan (GLOSSARY.md): the planet, label and length the next focus session uses, kept between sessions. */
export interface Plan {
  /** The planet, or null while none has been chosen. */
  readonly planet: Planet | null;
  /** The label: the id of a habit under the planet, or null for none. */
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
 * session records the planet it is given to (null outside focus), its label and planned length in minutes (null for an
 * untimed session, and outside focus), its trusted seconds (already
 * credited), its provisional seconds (hidden, held for the honesty report),
 * an untimed session's current hidden stretch, and whether it is paused (a
 * paused session passes no time).
 */
export interface Session {
  readonly mode: Mode;
  readonly since: number | null;
  readonly planet: Planet | null;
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
  /** The hive as it stood when the focus session began or the breather was taken, or the other hive as it took over since; null in tending, and in a session from an older save. */
  readonly from: ReportStart | null;
  /** What the first hive played of it, when the other took over during it (spec 09, The second hive). */
  readonly half?: FirstHalf;
}

/**
 * The first half of a session or breather in which the other hive took over:
 * the shell it was played on, the place of its defeat in `ladder.defeats` and
 * the step of the fall (absent from a half an older save kept, which ended
 * with it), the hive as it stood at the half's start and at its end, and the
 * cells that changed hands between them, for the ticks of the session's line
 * (absent from an older save's too). For the hive to be played back
 * whole (#594), the changes before the half began and the cells held at its
 * end, absent from a half kept before that.
 */
export interface FirstHalf {
  readonly shell: ShellId;
  readonly defeat: number;
  readonly fellAt?: number;
  readonly from: ReportStart;
  readonly to: ReportStart;
  readonly changes?: readonly HandChange[];
  readonly before?: readonly HandChange[];
  readonly held?: readonly string[];
}

/** What a session is given as it begins; a breather is given only `from`, tending nothing. */
export type SessionGiven = Partial<Pick<Session, 'planet' | 'habit' | 'minutes' | 'from'>>;

export const session = (mode: Mode, since: number | null, given: SessionGiven = {}): Session => ({
  mode,
  since,
  planet: null,
  habit: null,
  minutes: null,
  trusted: 0,
  provisional: NONE_AWAY,
  stretch: NONE_AWAY,
  paused: false,
  from: null,
  ...given,
});
