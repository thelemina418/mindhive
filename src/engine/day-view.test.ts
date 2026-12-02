import { describe, expect, it } from 'vitest';
import { advance, apply, dayView, initialState, type GameState } from './engine';
import { D } from './num';
import { startFocus } from './focus.test-helper';

const MIN = 60_000;

/** The opening hive with Sol on A, next to the Heart. */
const hived = (): GameState => apply(initialState(), { type: 'place', variety: 'Sol', cell: { q: 1, r: 0 }, at: 0 });

describe('a session’s start', () => {
  it('is kept in the history beside its end, so the day view can place it', () => {
    let s = startFocus(hived(), 10 * MIN, 25);
    s = advance(s, 25 * 60, 'focus');
    s = apply(s, { type: 'endFocus', at: 35 * MIN });
    expect(s.history.at(-1)).toMatchObject({ kind: 'session', start: 10 * MIN, at: 35 * MIN });
  });
});

const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
/** A host's local day in a zone `offset` hours from UTC, keyed as `d<n>`. */
const zone = (offset: number) => (ms: number) => `d${Math.floor((ms + offset * HOUR) / DAY)}`;

/** Writing ☿ and Reading ☽, with `history`, the clock at `clock`. */
const played = (history: GameState['history'], clock: number): GameState => {
  const habits = [
    { type: 'createHabit', name: 'Writing', planet: 'Mercury', at: 0 },
    { type: 'createHabit', name: 'Reading', planet: 'Moon', at: 0 },
  ] as const;
  return { ...habits.reduce<GameState>((s, a) => apply(s, a), { ...initialState(), unsealed: ['Mercury', 'Jupiter'] }), history, clock };
};

describe('the day view', () => {
  it('lays out one local day: its sessions at their start and end, in their habit’s planet, with their Hour, and its breathers', () => {
    const s = played(
      [
        { kind: 'session', at: 4 * DAY + 9 * HOUR, start: 4 * DAY + 8 * HOUR, habit: 'h1', hour: 'Mercury', credited: 3600, honey: D(1) },
        { kind: 'session', at: 5 * DAY + 9 * HOUR, start: 5 * DAY + 8 * HOUR + 30 * MIN, habit: 'h1', hour: 'Jupiter', credited: 1800, honey: D(1) },
        { kind: 'breather', at: 5 * DAY + 9 * HOUR + 5 * MIN, seconds: 300, honey: D(1), released: D(0) },
        { kind: 'swarm', at: 5 * DAY + 10 * HOUR, jelly: D(1), swarms: 1 },
        { kind: 'session', at: 5 * DAY + 13 * HOUR, start: 5 * DAY + 12 * HOUR + 35 * MIN, habit: null, hour: 'Moon', credited: 1500, honey: D(1) },
      ],
      6 * DAY + 12 * HOUR,
    );
    const v = dayView(s, zone(0), 'd5');
    expect(v).toEqual({
      day: 'd5',
      start: 5 * DAY,
      end: 6 * DAY,
      now: null,
      blocks: [
        { kind: 'session', start: 5 * DAY + 8 * HOUR + 30 * MIN, end: 5 * DAY + 9 * HOUR, habit: 'Writing', planet: 'Mercury', hour: 'Jupiter', credited: 1800 },
        { kind: 'breather', start: 5 * DAY + 9 * HOUR, end: 5 * DAY + 9 * HOUR + 5 * MIN },
        { kind: 'session', start: 5 * DAY + 12 * HOUR + 35 * MIN, end: 5 * DAY + 13 * HOUR, habit: null, planet: 'Sun', hour: 'Moon', credited: 1500 },
      ],
    });
  });

  it('places a session saved before starts were kept at its end less its credited time, and marks now on today', () => {
    // Five hours behind UTC: local day 5 runs from 05:00 UTC on day 5 to 05:00 UTC on day 6.
    const s = played([{ kind: 'session', at: 5 * DAY + 15 * HOUR, habit: 'h2', hour: null, credited: 2700, honey: D(1) }], 5 * DAY + 20 * HOUR);
    const v = dayView(s, zone(-5), 'd5');
    expect([v.start, v.end, v.now]).toEqual([5 * DAY + 5 * HOUR, 6 * DAY + 5 * HOUR, 5 * DAY + 20 * HOUR]);
    expect(v.blocks).toEqual([{ kind: 'session', start: 5 * DAY + 14 * HOUR + 15 * MIN, end: 5 * DAY + 15 * HOUR, habit: 'Reading', planet: 'Moon', hour: null, credited: 2700 }]);
  });

  it('draws away time held for the honesty report hollow after the session’s trusted part, and solid once answered Working', () => {
    // 30 minutes visible, then 20 hidden past the plan, ended on day 5 at 10:50.
    const begun = 5 * DAY + 10 * HOUR;
    let s = startFocus({ ...hived(), clock: begun }, begun, 30);
    s = advance(s, 1800, 'focus');
    s = apply(s, { type: 'hide', at: begun + 30 * MIN });
    s = advance(s, 1200, 'focus');
    s = apply(apply(s, { type: 'show', at: begun + 50 * MIN }), { type: 'endFocus', at: begun + 50 * MIN });
    s = { ...s, clock: begun + 50 * MIN };
    expect(dayView(s, zone(0), 'd5').blocks).toEqual([
      { kind: 'session', start: begun, end: begun + 30 * MIN, habit: 'Writing', planet: 'Moon', hour: 'Moon', credited: 1800 },
      { kind: 'held', start: begun + 30 * MIN, end: begun + 50 * MIN },
    ]);
    const answered = apply(s, { type: 'answerHonesty', working: true, at: begun + 51 * MIN });
    expect(dayView(answered, zone(0), 'd5').blocks).toEqual([{ kind: 'session', start: begun, end: begun + 50 * MIN, habit: 'Writing', planet: 'Moon', hour: 'Moon', credited: 3000 }]);
  });

  it('changes nothing in the game', () => {
    const s = played([{ kind: 'session', at: 5 * DAY + 9 * HOUR, start: 5 * DAY + 8 * HOUR, habit: 'h1', hour: 'Mercury', credited: 3600, honey: D(1) }], 5 * DAY + 12 * HOUR);
    const before = JSON.stringify(s);
    dayView(s, zone(0), 'd5');
    expect(JSON.stringify(s)).toBe(before);
  });
});
