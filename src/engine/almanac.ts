/**
 * The Almanac (spec 03): a planning view over real-life progress, built purely
 * from the history, the habits and the intentions. It has no effect on the
 * hive, and holds no streaks and no penalties.
 */
import type { Num } from './num';
import type { Planet } from './hive';
import { habitById, isSession, type GameState, type Habit, type HistoryEntry } from './state';
import { unsealedPlanets } from './habits';
import { ZERO } from './num';

/**
 * The host's local day for a wall-clock time (ms), as a key that is equal for
 * any two times on the same local day. The host passes it in, so the engine
 * reads no clock and no timezone.
 */
export type LocalDay = (ms: number) => string;

/** One habit as the Almanac shows it. Times are credited seconds. */
export interface AlmanacHabit {
  readonly id: string;
  readonly name: string;
  readonly planet: Planet;
  /** All credited time on the habit. */
  readonly total: number;
  /** Credited time today. */
  readonly today: number;
  /** Credited time per local day over the last 7 days, oldest first, ending today. */
  readonly last7: readonly number[];
  /** Credited time per local day over the last 30 days, oldest first, ending today. */
  readonly last30: readonly number[];
  /** The daily target in minutes, or null when none is set. */
  readonly intention: number | null;
}

/** One ended session or breather, or a swarm. A breather or swarm has no habit and credits no time. */
export interface AlmanacRow {
  readonly kind: HistoryEntry['kind'];
  readonly at: number;
  /** The local day it ended on. */
  readonly day: string;
  /** The habit's name, or null for a breather, a swarm or a session with no habit. */
  readonly habit: string | null;
  /** Credited seconds. */
  readonly credited: number;
  readonly honey: Num;
  /** The royal jelly a swarm paid; present only on a swarm's row. */
  readonly jelly?: Num;
}

/** One local day's credited focus time, for the 30-day chart. */
export interface AlmanacDay {
  readonly day: string;
  /** Credited seconds, all habits together. */
  readonly seconds: number;
}

/** The player's focus time as a whole. Times are credited seconds. */
export interface AlmanacStats {
  /** All credited focus time. */
  readonly total: number;
  /** Credited time over the last 7 local days, today included. */
  readonly week: number;
  /** Credited time today. */
  readonly today: number;
  /** How many focus sessions have ended. */
  readonly sessions: number;
  /** The longest session's credited time; 0 before any. */
  readonly longest: number;
  /** Planet time per planet, in the order planets open (☉, ☽, then as unsealed), leaving out a planet with none. */
  readonly planets: readonly { readonly planet: Planet; readonly seconds: number }[];
  /** The last 30 local days, oldest first, ending today. */
  readonly days: readonly AlmanacDay[];
}

export interface Almanac {
  /** The habits not archived: the Almanac's rows. */
  readonly habits: readonly AlmanacHabit[];
  /** The archived habits, their time still counted (ADR-0002). */
  readonly archived: readonly AlmanacHabit[];
  readonly stats: AlmanacStats;
  /** Sessions, breathers and swarms, oldest first. */
  readonly history: readonly AlmanacRow[];
}

/**
 * The last `count` local days ending on the day of `now`, oldest first. Steps
 * back half a day at a time, which never skips a day (none is under 23 hours).
 */
function lastDays(now: number, localDay: LocalDay, count: number): string[] {
  const days: string[] = [];
  for (let t = now; days.length < count; t -= 12 * 3_600_000) {
    const day = localDay(t);
    if (days[days.length - 1] !== day) days.push(day);
  }
  return days.reverse();
}

/** "Today" is the day of the state's clock: the last time the host brought it up to. */
export function almanac(state: GameState, localDay: LocalDay): Almanac {
  const now = state.clock ?? state.history[state.history.length - 1]?.at ?? 0;
  const month = lastDays(now, localDay, 30);

  const sessions = state.history.filter(isSession);
  const perDay = (from: readonly typeof sessions[number][]): Map<string, number> => {
    const days = new Map<string, number>();
    for (const e of from) days.set(localDay(e.at), (days.get(localDay(e.at)) ?? 0) + e.credited);
    return days;
  };
  const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);

  const ofHabit = (h: Habit): AlmanacHabit => {
    const own = sessions.filter((e) => e.habit === h.id);
    const days = perDay(own);
    const last30 = month.map((d) => days.get(d) ?? 0);
    return {
      id: h.id,
      name: h.name,
      planet: h.planet,
      total: sum(own.map((e) => e.credited)),
      today: last30[last30.length - 1]!,
      last7: last30.slice(-7),
      last30,
      intention: state.intentions[h.id] ?? null,
    };
  };

  const all = perDay(sessions);
  const days = month.map((day) => ({ day, seconds: all.get(day) ?? 0 }));
  const planets = [...unsealedPlanets(state), ...(Object.keys(state.planetTime) as Planet[])]
    .filter((p, i, ps) => ps.indexOf(p) === i && (state.planetTime[p] ?? 0) > 0)
    .map((planet) => ({ planet, seconds: state.planetTime[planet]! }));
  const stats: AlmanacStats = {
    total: sum(sessions.map((e) => e.credited)),
    week: sum(days.slice(-7).map((d) => d.seconds)),
    today: days[days.length - 1]!.seconds,
    sessions: sessions.length,
    longest: Math.max(0, ...sessions.map((e) => e.credited)),
    planets,
    days,
  };

  const row = (e: HistoryEntry): AlmanacRow => {
    const day = localDay(e.at);
    if (e.kind === 'swarm') return { kind: e.kind, at: e.at, day, habit: null, credited: 0, honey: ZERO, jelly: e.jelly };
    if (e.kind === 'breather') return { kind: e.kind, at: e.at, day, habit: null, credited: 0, honey: e.honey };
    return { kind: e.kind, at: e.at, day, habit: habitById(state, e.habit)?.name ?? null, credited: e.credited, honey: e.honey };
  };
  const history = state.history.map(row);

  return {
    habits: state.habits.filter((h) => !h.archived).map(ofHabit),
    archived: state.habits.filter((h) => h.archived).map(ofHabit),
    stats,
    history,
  };
}
