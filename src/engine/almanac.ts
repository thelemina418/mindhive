/**
 * The Almanac (GLOSSARY.md): a planning view over real-life progress, built purely
 * from the history, the habits and the intentions, by planet (spec 10, part
 * 1). It has no effect on the hive, and holds no streaks and no penalties.
 */
import { PLANETS, type Planet } from './planets';
import { habitById, habitsUnder } from './habit-lookups';
import { isSession, type GameState, type HistoryEntry, type SessionEntry } from './state';

/**
 * The host's local day for a wall-clock time (ms), as a key that is equal for
 * any two times on the same local day. The host passes it in, so the engine
 * reads no clock and no timezone.
 */
export type LocalDay = (ms: number) => string;

/** A label's part of a planet's focus time: a habit's, or the sessions with none. Times are credited seconds. */
export interface AlmanacLabel {
  /** The habit's id, or null for the sessions with no label. */
  readonly id: string | null;
  /** The habit's name, or null for the sessions with no label. */
  readonly name: string | null;
  /** Whether it is an active habit under the planet now, so offered as a label; a moved or archived one keeps its past here. */
  readonly offered: boolean;
  /** The credited time of the planet's sessions it labels. */
  readonly total: number;
}

/** One planet as the Almanac shows it, from the sessions given to it: ☉'s are its own, not all the focus that levels it. Times are credited seconds. */
export interface AlmanacPlanet {
  readonly planet: Planet;
  /** All credited time given to it. */
  readonly total: number;
  /** Credited time today. */
  readonly today: number;
  /** Credited time per local day over the last 7 days, oldest first, ending today. */
  readonly last7: readonly number[];
  /**
   * Credited time per local day for its 30-day strip, oldest first, ending
   * today: from the day of its first session (today before any), or the last
   * 30 days once 30 have passed (`chartDays`).
   */
  readonly days: readonly number[];
  /** The strip's days not yet come, drawn empty after today: 30 less `days`. */
  readonly toCome: number;
  /** Credited time by local day, over its whole history; a day with none is not in it. */
  readonly perDay: ReadonlyMap<string, number>;
  /** The daily target in minutes, or null when none is set. */
  readonly intention: number | null;
  /** Its time by label: its habits in the order made, then those it has time of but holds no longer, then the sessions with none, if any. */
  readonly labels: readonly AlmanacLabel[];
}

/** One ended session or breather. A breather has no planet and credits no time. */
export interface AlmanacRow {
  /** Its place in the history: what `setLabel` names it by. */
  readonly entry: number;
  readonly kind: HistoryEntry['kind'];
  readonly at: number;
  /** When it began (wall-clock ms). */
  readonly start: number;
  /** The local day it ended on. */
  readonly day: string;
  /** The planet it was given to, or null for a breather. */
  readonly planet: Planet | null;
  /** Its label: the habit's id and name, or null with none. */
  readonly label: { readonly id: string; readonly name: string } | null;
  /** Credited seconds: none for a breather. */
  readonly credited: number;
  /** The time it ran, in seconds: a session's credited time, a breather's time run. */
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
  /** Credited time by local day, all planets together, over the whole history; a day with none is not in it. */
  readonly perDay: ReadonlyMap<string, number>;
  /** The player's first day, where the calendar begins: the day their first session began, or today before any. */
  readonly firstDay: string;
}

export interface Almanac {
  /** The seven planets, in Tree order. */
  readonly planets: readonly AlmanacPlanet[];
  readonly stats: AlmanacStats;
  /** Sessions and breathers, oldest first. */
  readonly history: readonly AlmanacRow[];
}

/** The last `count` local days ending on the day of `now`, oldest first. */
function lastDays(now: number, localDay: LocalDay, count: number): string[] {
  return lastDayTimes(now, localDay, count).map(localDay).reverse();
}

/**
 * A time on each of the last `count` local days ending on the day of `now`,
 * newest first. Steps back half a day at a time, which never skips a day
 * (none is under 23 hours).
 */
function lastDayTimes(now: number, localDay: LocalDay, count: number): number[] {
  const times: number[] = [];
  for (let t = now; times.length < count; t -= 12 * 3_600_000) {
    if (times.length === 0 || localDay(times[times.length - 1]!) !== localDay(t)) times.push(t);
  }
  return times;
}

/** How many days a time chart spans once it is full. */
export const CHART_DAYS = 30;

/**
 * A time chart's days (#412): from the local day of `first` to the day of
 * `now`, oldest first, while fewer than 30 days have passed, so the chart fills
 * from the left, `toCome` days not yet come after today; once 30 have passed
 * (or with `first` after `now`'s day, or null: today alone), the last 30 ending
 * today, none to come.
 */
export function chartDays(now: number, localDay: LocalDay, first: number | null): { readonly days: readonly string[]; readonly toCome: number } {
  const month = lastDays(now, localDay, CHART_DAYS);
  const from = first === null || first > now ? month.length - 1 : month.indexOf(localDay(first));
  const days = from < 0 ? month : month.slice(from);
  return { days, toCome: CHART_DAYS - days.length };
}

/** When a session began: its start, else its end less its credited time. */
const beganAt = (e: SessionEntry): number => e.start ?? e.at - e.credited * 1000;

/** The Almanac's now: the state's clock, the last time the host brought it up to, else the last entry's time. */
export const almanacNow = (state: Pick<GameState, 'clock' | 'history'>): number => state.clock ?? state.history[state.history.length - 1]?.at ?? 0;

/** "Today" is the day of the state's clock: the last time the host brought it up to. */
export function almanac(state: GameState, localDay: LocalDay): Almanac {
  const now = almanacNow(state);
  const month = lastDays(now, localDay, 7);

  const sessions = state.history.filter(isSession);
  const perDay = (from: readonly typeof sessions[number][]): Map<string, number> => {
    const days = new Map<string, number>();
    for (const e of from) days.set(localDay(e.at), (days.get(localDay(e.at)) ?? 0) + e.credited);
    return days;
  };
  const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);

  const ofPlanet = (planet: Planet): AlmanacPlanet => {
    const own = sessions.filter((e) => e.planet === planet);
    const perOwn = perDay(own);
    const chart = chartDays(now, localDay, own[0] ? beganAt(own[0]) : null);
    const label = (id: string | null, offered: boolean): AlmanacLabel => ({
      id,
      name: habitById(state, id)?.name ?? null,
      offered,
      total: sum(own.filter((e) => e.habit === id).map((e) => e.credited)),
    });
    const offered = habitsUnder(state, planet).map((h) => h.id);
    const past = state.habits.map((h) => h.id).filter((id) => !offered.includes(id) && own.some((e) => e.habit === id));
    return {
      planet,
      total: sum(own.map((e) => e.credited)),
      today: perOwn.get(localDay(now)) ?? 0,
      last7: month.map((d) => perOwn.get(d) ?? 0),
      days: chart.days.map((d) => perOwn.get(d) ?? 0),
      toCome: chart.toCome,
      perDay: perOwn,
      intention: state.intentions[planet] ?? null,
      labels: [...offered.map((id) => label(id, true)), ...past.map((id) => label(id, false)), ...(own.some((e) => e.habit === null) ? [label(null, false)] : [])],
    };
  };

  const all = perDay(sessions);
  const stats: AlmanacStats = {
    total: sum(sessions.map((e) => e.credited)),
    week: sum(month.map((d) => all.get(d) ?? 0)),
    today: all.get(localDay(now)) ?? 0,
    sessions: sessions.length,
    longest: Math.max(0, ...sessions.map((e) => e.credited)),
    perDay: all,
    firstDay: localDay(Math.min(now, sessions[0] ? beganAt(sessions[0]) : now)),
  };

  const row = (e: HistoryEntry, entry: number): AlmanacRow => {
    const day = localDay(e.at);
    if (e.kind === 'breather') return { entry, kind: e.kind, at: e.at, start: e.at - e.seconds * 1000, day, planet: null, label: null, credited: 0, seconds: e.seconds };
    const habit = habitById(state, e.habit);
    return { entry, kind: e.kind, at: e.at, start: beganAt(e), day, planet: e.planet, label: habit ? { id: habit.id, name: habit.name } : null, credited: e.credited, seconds: e.credited };
  };

  return { planets: PLANETS.map(ofPlanet), stats, history: state.history.map(row) };
}

/** One mark on the day view's strip. Times are wall-clock ms. */
export type DayBlock =
  /**
   * A focus session: its label (null for none), the planet it was given to,
   * whose treatment it wears, and its credited seconds.
   */
  | {
      readonly kind: 'session';
      readonly start: number;
      readonly end: number;
      readonly habit: string | null;
      readonly planet: Planet;
      readonly credited: number;
    }
  /** A breather, at the time it ran. */
  | { readonly kind: 'breather'; readonly start: number; readonly end: number }
  /** Away time held for the honesty report: hollow until it is answered. */
  | { readonly kind: 'held'; readonly start: number; readonly end: number }
  /** The session or breather running now, from its start to the state's clock (#471): not yet in the history, nor in the day's sum. A breather has no planet. */
  | { readonly kind: 'running'; readonly start: number; readonly end: number; readonly habit: string | null; readonly planet: Planet | null };

/** One local day as the day view draws it: its bounds, the time now if it is today, and its blocks in order. */
export interface DayView {
  readonly day: string;
  /** The day's first ms. */
  readonly start: number;
  /** The next day's first ms. */
  readonly end: number;
  /** The state's clock when the day is today, else null. */
  readonly now: number | null;
  readonly blocks: readonly DayBlock[];
}

/** A day's longest span, in ms, with slack for a clock change. */
const SPAN = 26 * 3_600_000;

/** A time on the local `day`, looked for from now back to the first of the history, or null with none. Half a day at a time, as `lastDayTimes`. */
function timeOn(state: GameState, localDay: LocalDay, day: string): number | null {
  const now = almanacNow(state);
  const e = state.history[0];
  const first = Math.min(now, e ? (isSession(e) ? beganAt(e) : e.at) : now) - 24 * 3_600_000;
  for (let t = now; t >= first; t -= 12 * 3_600_000) if (localDay(t) === day) return t;
  return null;
}

/** The first ms in (`lo`, `hi`] at which `past` holds, given it fails at `lo`, holds at `hi` and never fails again once it holds. */
function firstWhere(lo: number, hi: number, past: (ms: number) => boolean): number {
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (past(mid)) hi = mid;
    else lo = mid;
  }
  return hi;
}

/**
 * The Almanac's day view: the local `day` (a key `localDay` gives,
 * any since the history began), each session at the time it ran, each breather, and
 * the away time still held for the honesty report, drawn after the trusted
 * part of its session, and the session or breather running now. A planning view only: it reads the state and changes
 * nothing. A day outside the history shows today.
 */
export function dayView(state: GameState, localDay: LocalDay, day: string): DayView {
  const now = almanacNow(state);
  const inDay = timeOn(state, localDay, day) ?? now;
  const shown = localDay(inDay);
  const start = firstWhere(inDay - SPAN, inDay, (ms) => localDay(ms) === shown);
  const end = firstWhere(inDay, inDay + SPAN, (ms) => localDay(ms) !== shown);

  const sessionBlock = (e: SessionEntry, from: number, to: number, credited: number): DayBlock => ({
    kind: 'session',
    start: from,
    end: to,
    habit: habitById(state, e.habit)?.name ?? null,
    planet: e.planet,
    credited,
  });
  const blocks: DayBlock[] = [];
  for (const e of state.history) {
    if (e.kind === 'session') blocks.push(sessionBlock(e, beganAt(e), e.at, e.credited));
    else if (e.kind === 'breather') blocks.push({ kind: 'breather', start: e.at - e.seconds * 1000, end: e.at });
  }
  // A session whose honesty report is owed is not yet in the history: its trusted part, then its held time.
  const r = state.report;
  if (state.honesty && r?.kind === 'session') {
    const away = state.honesty.seconds * 1000;
    const from = r.start ?? r.at - r.credited * 1000 - away;
    if (r.at - away > from) blocks.push(sessionBlock(r, from, r.at - away, r.credited));
    blocks.push({ kind: 'held', start: r.at - away, end: r.at });
  }
  const { mode, since, planet, habit: on } = state.session;
  if (mode !== 'tending' && since !== null) {
    blocks.push({ kind: 'running', start: since, end: Math.max(since, now), habit: habitById(state, on)?.name ?? null, planet });
  }
  return {
    day: localDay(inDay),
    start,
    end,
    now: localDay(now) === localDay(inDay) ? now : null,
    blocks: blocks.filter((b) => b.end > start && b.start < end),
  };
}
