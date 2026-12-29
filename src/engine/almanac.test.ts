import { describe, expect, it } from 'vitest';
import { advanceTo, almanac, dayView, initialState, type GameState, type HistoryEntry } from './engine';
import { acted, habited } from './cadence.test-helper';
import { chartDays } from './almanac';

/** UTC days, so the tests read no timezone. */
const utcDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const DAY = 86_400_000;
const T0 = Date.UTC(2026, 11, 6, 12);

const game = (history: HistoryEntry[], extra: Partial<GameState> = {}): GameState => ({
  ...initialState(),
  clock: T0,
  habits: [
    { id: 'h1', name: 'Writing', planet: 'Moon', archived: false },
    { id: 'h2', name: 'Running', planet: 'Mars', archived: true },
  ],
  habitCount: 2,
  history,
  ...extra,
});

describe('the Almanac', () => {
  const history: HistoryEntry[] = [
    { kind: 'session', at: T0 - 8 * DAY, start: T0 - 8 * DAY - 1_500_000, habit: 'h1', planet: 'Moon', credited: 1500 },
    { kind: 'session', at: T0 - DAY, habit: 'h2', planet: 'Mars', credited: 3000 },
    { kind: 'breather', at: T0 - DAY + 600_000, seconds: 600 },
    { kind: 'session', at: T0 - 3_600_000, habit: 'h1', planet: 'Moon', credited: 1200 },
    { kind: 'session', at: T0 - 1_800_000, habit: null, planet: 'Sun', credited: 600 },
  ];

  it('totals each planet from the sessions given to it: today, the last 7 and 30 days, and its intention', () => {
    const a = almanac(game(history, { intentions: { Moon: 30 } }), utcDay);
    expect(a.planets.map((p) => [p.planet, p.total])).toEqual([['Saturn', 0], ['Jupiter', 0], ['Mars', 3000], ['Sun', 600], ['Venus', 0], ['Mercury', 0], ['Moon', 2700]]);
    const moon = a.planets.at(-1)!;
    expect(moon).toMatchObject({ planet: 'Moon', total: 2700, today: 1200, intention: 30 });
    expect(moon.last7).toEqual([0, 0, 0, 0, 0, 0, 1200]);
    // Its strip begins on the day of its first session, 8 days ago: 9 days come, 21 to come.
    expect(moon.days).toEqual([1500, 0, 0, 0, 0, 0, 0, 0, 1200]);
    expect(moon.toCome).toBe(21);
    expect([...moon.perDay]).toEqual([['2026-11-28', 1500], ['2026-12-06', 1200]]);
  });

  it('breaks a planet’s time down by habit: its own first, then those it holds no longer, then the sessions with none', () => {
    const own = { id: 'h3', name: 'Dreams', planet: 'Moon' as const, archived: false };
    const moved: GameState = { ...game([...history, { kind: 'session', at: T0 - 60_000, habit: null, planet: 'Moon', credited: 300 }]), habits: [{ id: 'h1', name: 'Writing', planet: 'Mercury', archived: false }, { id: 'h2', name: 'Running', planet: 'Mars', archived: true }, own] };
    const labels = (planet: string) => almanac(moved, utcDay).planets.find((p) => p.planet === planet)!.labels.map((l) => [l.name, l.offered, l.total]);
    expect(labels('Moon')).toEqual([['Dreams', true, 0], ['Writing', false, 2700], [null, false, 300]]);
    expect(labels('Mercury')).toEqual([['Writing', true, 0]]);
    expect(labels('Mars')).toEqual([['Running', false, 3000]]);
    expect(labels('Saturn')).toEqual([]);
  });

  it('counts the whole of focus time in its stats, breathers apart', () => {
    const { stats } = almanac(game(history), utcDay);
    expect(stats).toMatchObject({ total: 6300, week: 4800, today: 1800, sessions: 4, longest: 3000 });
    expect([...stats.perDay]).toEqual([['2026-11-28', 1500], ['2026-12-05', 3000], ['2026-12-06', 1800]]);
    expect(stats.firstDay).toBe('2026-11-28');
  });

  it('lists the history oldest first, each session with its planet and label, a breather with neither nor credited time, and the time it ran', () => {
    const rows = almanac(game(history), utcDay).history;
    expect(rows.map((r) => [r.entry, r.kind, r.planet, r.label?.name ?? null, r.credited, r.seconds])).toEqual([
      [0, 'session', 'Moon', 'Writing', 1500, 1500],
      [1, 'session', 'Mars', 'Running', 3000, 3000],
      [2, 'breather', null, null, 0, 600],
      [3, 'session', 'Moon', 'Writing', 1200, 1200],
      [4, 'session', 'Sun', null, 600, 600],
    ]);
    // When each began: its own start, else its end less the time it ran.
    expect(rows.slice(0, 3).map((r) => r.at - r.start)).toEqual([1_500_000, 3_000_000, 600_000]);
  });

  it('is empty before any session, and has no streaks or penalties to show', () => {
    const a = almanac({ ...initialState(), clock: T0 }, utcDay);
    expect(a.stats).toMatchObject({ total: 0, sessions: 0, longest: 0, firstDay: '2026-12-06' });
    expect(Object.keys(a).sort()).toEqual(['history', 'planets', 'stats']);
  });

  it('draws a day’s sessions and breathers on the day view, with now on today only', () => {
    const today = dayView(game(history), utcDay, '2026-12-06');
    expect(today.blocks.map((b) => b.kind)).toEqual(['session', 'session']);
    expect(today.now).toBe(T0);
    const before = dayView(game(history), utcDay, '2026-12-05');
    expect(before.blocks.map((b) => b.kind)).toEqual(['session', 'breather']);
    expect(before.now).toBeNull();
  });

  it('opens any day since the first, however long ago, and today for a day outside them (#659)', () => {
    const s = game([{ kind: 'session', at: T0 - 400 * DAY, habit: null, planet: 'Sun', credited: 600 }, ...history]);
    expect(dayView(s, utcDay, utcDay(T0 - 400 * DAY))).toMatchObject({ day: utcDay(T0 - 400 * DAY), now: null, blocks: [{ kind: 'session', credited: 600 }] });
    expect(dayView(s, utcDay, utcDay(T0 - 200 * DAY)).blocks).toEqual([]);
    expect(dayView(s, utcDay, '2020-01-01').day).toBe('2026-12-06');
  });
});

describe('the session or breather running now on the day view (#471)', () => {
  const begun = acted(advanceTo(habited(), 0), { type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: null, at: 0 });

  it('draws the session from its start to now, growing, with its habit and planet, apart from those ended', () => {
    const at = (ms: number) => dayView(advanceTo(begun, ms), utcDay, '1970-01-01').blocks;
    expect(at(5 * 60_000)).toEqual([{ kind: 'running', start: 0, end: 5 * 60_000, habit: 'Writing', planet: 'Moon' }]);
    expect(at(12 * 60_000)).toMatchObject([{ kind: 'running', end: 12 * 60_000 }]);
  });

  it('draws a breather the same way with no planet, and neither once it has ended', () => {
    const min = 60_000;
    const tended = acted(advanceTo(begun, 15 * min), { type: 'endFocus', at: 15 * min }, { type: 'dismiss', at: 15 * min });
    expect(dayView(tended, utcDay, '1970-01-01').blocks.map((b) => b.kind)).toEqual(['session']);
    const resting = advanceTo(acted(tended, { type: 'takeBreather', at: 16 * min }), 17 * min);
    expect(dayView(resting, utcDay, '1970-01-01').blocks.at(-1)).toEqual({ kind: 'running', start: 16 * min, end: 17 * min, habit: null, planet: null });
  });
});

describe('a time chart’s days fill from the left (#412)', () => {
  it('begins on the first day and runs to today, the rest of the 30 to come', () => {
    expect(chartDays(T0, utcDay, T0 - 2 * DAY)).toEqual({ days: ['2026-12-04', '2026-12-05', '2026-12-06'], toCome: 27 });
  });

  it('is today alone on the first day, before any session, or with a first day after today', () => {
    for (const first of [T0 - 3_600_000, null, T0 + DAY]) expect(chartDays(T0, utcDay, first)).toEqual({ days: ['2026-12-06'], toCome: 29 });
  });

  it('is the last 30 days ending today once 30 have passed', () => {
    for (const first of [T0 - 29 * DAY, T0 - 400 * DAY]) {
      const { days, toCome } = chartDays(T0, utcDay, first);
      expect([days.length, days[0], days.at(-1), toCome]).toEqual([30, '2026-11-07', '2026-12-06', 0]);
    }
  });

  it('takes the day their first session began for the player’s first, though it ended the next day', () => {
    const midnight = Date.UTC(2026, 11, 4);
    const { stats } = almanac(game([{ kind: 'session', at: midnight + 600_000, start: midnight - 600_000, habit: null, planet: 'Sun', credited: 1200 }]), utcDay);
    expect([stats.firstDay, ...stats.perDay]).toEqual(['2026-12-03', ['2026-12-04', 1200]]);
  });

  it('starts a planet’s strip on its own first session, not the player’s', () => {
    const a = almanac(game([
      { kind: 'session', at: T0 - 5 * DAY, habit: null, planet: 'Sun', credited: 600 },
      { kind: 'session', at: T0 - DAY, habit: 'h1', planet: 'Moon', credited: 900 },
    ]), utcDay);
    expect(a.stats.firstDay).toBe('2026-12-01');
    expect(a.planets.at(-1)).toMatchObject({ days: [900, 0], toCome: 28, today: 0, last7: [0, 0, 0, 0, 0, 900, 0] });
  });
});
