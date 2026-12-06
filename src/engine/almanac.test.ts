import { describe, expect, it } from 'vitest';
import { almanac, dayView, initialState, type GameState, type HistoryEntry } from './engine';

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
    { kind: 'session', at: T0 - 8 * DAY, start: T0 - 8 * DAY - 1_500_000, habit: 'h1', credited: 1500 },
    { kind: 'session', at: T0 - DAY, habit: 'h2', credited: 3000 },
    { kind: 'breather', at: T0 - DAY + 600_000, seconds: 600 },
    { kind: 'session', at: T0 - 3_600_000, habit: 'h1', credited: 1200 },
    { kind: 'session', at: T0 - 1_800_000, habit: null, credited: 600 },
  ];

  it('totals each habit, today, the last 7 and 30 days, and its intention', () => {
    const a = almanac(game(history, { intentions: { h1: 30 } }), utcDay);
    expect(a.habits).toHaveLength(1);
    const [writing] = a.habits;
    expect(writing).toMatchObject({ id: 'h1', total: 2700, today: 1200, intention: 30 });
    expect(writing!.last7).toEqual([0, 0, 0, 0, 0, 0, 1200]);
    expect(writing!.last30[30 - 9]).toBe(1500);
    expect(a.archived.map((h) => [h.name, h.total])).toEqual([['Running', 3000]]);
  });

  it('counts the whole of focus time in its stats, breathers apart', () => {
    const { stats } = almanac(game(history, { planetTime: { Mars: 3000, Sun: 6300, Moon: 2700 } }), utcDay);
    expect(stats).toMatchObject({ total: 6300, week: 4800, today: 1800, sessions: 4, longest: 3000 });
    expect(stats.planets).toEqual([
      { planet: 'Mars', seconds: 3000 },
      { planet: 'Sun', seconds: 6300 },
      { planet: 'Moon', seconds: 2700 },
    ]);
    expect(stats.days).toHaveLength(30);
    expect(stats.days.at(-1)).toEqual({ day: '2026-12-06', seconds: 1800 });
  });

  it('lists the history oldest first, a breather with no habit or credited time, and the time it ran', () => {
    const rows = almanac(game(history), utcDay).history;
    expect(rows.map((r) => [r.kind, r.habit, r.credited, r.seconds])).toEqual([
      ['session', 'Writing', 1500, 1500],
      ['session', 'Running', 3000, 3000],
      ['breather', null, 0, 600],
      ['session', 'Writing', 1200, 1200],
      ['session', null, 600, 600],
    ]);
  });

  it('is empty before any session, and has no streaks or penalties to show', () => {
    const a = almanac({ ...initialState(), clock: T0 }, utcDay);
    expect(a.stats).toMatchObject({ total: 0, sessions: 0, longest: 0, planets: [] });
    expect(Object.keys(a).sort()).toEqual(['archived', 'habits', 'history', 'stats']);
  });

  it('draws a day’s sessions and breathers on the day view, with now on today only', () => {
    const today = dayView(game(history), utcDay, '2026-12-06');
    expect(today.blocks.map((b) => b.kind)).toEqual(['session', 'session']);
    expect(today.now).toBe(T0);
    const before = dayView(game(history), utcDay, '2026-12-05');
    expect(before.blocks.map((b) => b.kind)).toEqual(['session', 'breather']);
    expect(before.now).toBeNull();
  });
});
