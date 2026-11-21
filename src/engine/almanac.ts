/**
 * The Almanac (spec 03): a planning view over real-life progress, built purely
 * from the history, the habits and the intentions. It has no effect on the
 * hive, and holds no streaks and no penalties.
 */
import type { Num } from './num';
import type { Planet } from './hive';
import { isBreather, type GameState } from './engine';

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

/** One ended session or breather. A breather has no habit and credits no time. */
export interface AlmanacRow {
  readonly at: number;
  /** The local day it ended on. */
  readonly day: string;
  /** The habit's name, or null for a breather. */
  readonly habit: string | null;
  /** Credited seconds. */
  readonly credited: number;
  readonly honey: Num;
}

export interface Almanac {
  readonly habits: readonly AlmanacHabit[];
  /** Sessions and breathers, oldest first. */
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
  const names = new Map(state.habits.map((h) => [h.id, h.name]));

  const habits = state.habits.map((h): AlmanacHabit => {
    const perDay = new Map<string, number>();
    let total = 0;
    for (const e of state.history) {
      if (isBreather(e) || e.habit !== h.id) continue;
      total += e.credited;
      const day = localDay(e.at);
      perDay.set(day, (perDay.get(day) ?? 0) + e.credited);
    }
    const last30 = month.map((d) => perDay.get(d) ?? 0);
    return {
      id: h.id,
      name: h.name,
      planet: h.planet,
      total,
      today: last30[last30.length - 1]!,
      last7: last30.slice(-7),
      last30,
      intention: state.intentions[h.id] ?? null,
    };
  });

  const history = state.history.map(
    (e): AlmanacRow =>
      isBreather(e)
        ? { at: e.at, day: localDay(e.at), habit: null, credited: 0, honey: e.honey }
        : { at: e.at, day: localDay(e.at), habit: names.get(e.habit) ?? null, credited: e.credited, honey: e.honey },
  );

  return { habits, history };
}
