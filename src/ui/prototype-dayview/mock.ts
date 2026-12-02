/**
 * PROTOTYPE (spec 15, ticket #129): mock days of sessions for the day view.
 * Throwaway; never merged. Times are minutes since local midnight.
 */
import type { Planet } from '../../engine/hive';

export interface MockHabit {
  readonly name: string;
  readonly planet: Planet;
}

export const HABITS = {
  writing: { name: 'Writing', planet: 'Mercury' },
  running: { name: 'Running', planet: 'Mars' },
  piano: { name: 'Piano', planet: 'Venus' },
  reading: { name: 'Reading', planet: 'Jupiter' },
  sitting: { name: 'Sitting', planet: 'Moon' },
  accounts: { name: 'Accounts', planet: 'Saturn' },
} as const satisfies Record<string, MockHabit>;

export type Entry =
  /** A focus session: its habit (null for none) and its Hour. */
  | { kind: 'session'; start: number; end: number; habit: MockHabit | null; hour: Planet }
  /** A breather, drawn as a thin tick. */
  | { kind: 'breather'; start: number; end: number }
  /** Held away time: hollow until answered; once answered Working it takes a habit and Hour like a session. */
  | { kind: 'held'; start: number; end: number; answered: { habit: MockHabit | null; hour: Planet } | null };

export interface MockDay {
  readonly label: string;
  readonly entries: readonly Entry[];
  /** For today, the time now (minutes); null for a past day. */
  readonly now: number | null;
}

const t = (h: number, m = 0) => h * 60 + m;
const H = HABITS;

/** Today: a full day with every case on it. */
const today: MockDay = {
  label: 'Wed 2 Dec',
  now: t(22, 40),
  entries: [
    { kind: 'session', start: t(6, 35), end: t(7, 5), habit: H.running, hour: 'Mars' },
    { kind: 'breather', start: t(7, 5), end: t(7, 10) },
    { kind: 'session', start: t(8, 30), end: t(9, 20), habit: H.writing, hour: 'Mercury' },
    { kind: 'breather', start: t(9, 20), end: t(9, 25) },
    { kind: 'session', start: t(9, 25), end: t(10, 15), habit: H.writing, hour: 'Jupiter' },
    { kind: 'breather', start: t(10, 15), end: t(10, 30) },
    { kind: 'session', start: t(10, 30), end: t(10, 55), habit: H.accounts, hour: 'Saturn' },
    { kind: 'session', start: t(12, 30), end: t(13, 0), habit: H.reading, hour: 'Jupiter' },
    { kind: 'held', start: t(13, 50), end: t(15, 35), answered: { habit: H.writing, hour: 'Venus' } },
    { kind: 'session', start: t(16, 10), end: t(16, 55), habit: H.piano, hour: 'Saturn' },
    { kind: 'breather', start: t(16, 55), end: t(17, 0) },
    { kind: 'session', start: t(17, 0), end: t(17, 25), habit: H.piano, hour: 'Venus' },
    { kind: 'session', start: t(18, 0), end: t(18, 20), habit: null, hour: 'Moon' },
    { kind: 'held', start: t(19, 5), end: t(21, 30), answered: null },
    { kind: 'session', start: t(21, 45), end: t(22, 5), habit: H.sitting, hour: 'Moon' },
    { kind: 'breather', start: t(22, 5), end: t(22, 10) },
  ],
};

/** Yesterday: sparser, a long answered away block, one held away still unanswered at night. */
const yesterday: MockDay = {
  label: 'Tue 1 Dec',
  now: null,
  entries: [
    { kind: 'session', start: t(7, 0), end: t(7, 45), habit: H.running, hour: 'Sun' },
    { kind: 'session', start: t(9, 0), end: t(10, 30), habit: H.writing, hour: 'Mercury' },
    { kind: 'breather', start: t(10, 30), end: t(10, 40) },
    { kind: 'session', start: t(10, 40), end: t(11, 30), habit: H.writing, hour: 'Mercury' },
    { kind: 'held', start: t(11, 30), end: t(14, 0), answered: { habit: H.reading, hour: 'Jupiter' } },
    { kind: 'session', start: t(15, 20), end: t(15, 45), habit: H.accounts, hour: 'Mars' },
    { kind: 'breather', start: t(15, 45), end: t(15, 50) },
    { kind: 'session', start: t(20, 15), end: t(21, 0), habit: H.piano, hour: 'Venus' },
    { kind: 'held', start: t(23, 0), end: t(24, 0), answered: null },
  ],
};

/** A small seeded generator, so the older days stay the same across reloads. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

const PLANETS_FOR_HOUR: Planet[] = ['Mercury', 'Mars', 'Venus', 'Jupiter', 'Moon', 'Saturn'];
const HABIT_LIST: MockHabit[] = Object.values(HABITS);
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function generated(daysAgo: number): MockDay {
  const date = new Date(2026, 11, 2 - daysAgo);
  const label = `${WEEKDAYS[date.getDay()]} ${date.getDate()} ${date.toLocaleString('en-GB', { month: 'short' })}`;
  const r = rng(daysAgo * 7919);
  if (r() < 0.15) return { label, now: null, entries: [] };
  const entries: Entry[] = [];
  let at = t(6) + Math.floor(r() * 180);
  const count = 2 + Math.floor(r() * 5);
  for (let i = 0; i < count && at < t(23); i++) {
    const habit = r() < 0.08 ? null : HABIT_LIST[Math.floor(r() * HABIT_LIST.length)]!;
    const hour = habit && r() < 0.7 ? habit.planet : PLANETS_FOR_HOUR[Math.floor(r() * PLANETS_FOR_HOUR.length)]!;
    const len = [25, 25, 30, 45, 50, 60, 90][Math.floor(r() * 7)]!;
    const end = Math.min(at + len, t(24));
    if (r() < 0.12) entries.push({ kind: 'held', start: at, end: Math.min(at + 90, t(24)), answered: { habit, hour } });
    else entries.push({ kind: 'session', start: at, end, habit, hour });
    at = entries.at(-1)!.end;
    if (r() < 0.5 && at < t(23, 50)) {
      entries.push({ kind: 'breather', start: at, end: at + 5 });
      at += 5;
    }
    at += Math.floor(r() * 240);
  }
  return { label, now: null, entries };
}

/** The last 30 days, oldest first, ending today. */
export const DAYS: readonly MockDay[] = Array.from({ length: 30 }, (_, i) => {
  const daysAgo = 29 - i;
  return daysAgo === 0 ? today : daysAgo === 1 ? yesterday : generated(daysAgo);
});

/** Credited minutes on a day: sessions, and held away time once answered Working. */
export const creditedMinutes = (d: MockDay): number =>
  d.entries.reduce((sum, e) => sum + (e.kind === 'session' || (e.kind === 'held' && e.answered) ? e.end - e.start : 0), 0);
