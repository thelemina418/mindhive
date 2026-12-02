import { describe, expect, it } from 'vitest';
import { D } from './num';
import { almanac, apply, initialState, reveal, type BreatherEntry, type GameState, type SessionEntry } from './engine';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/** A host's local day in a zone `offset` hours from UTC, keyed as `d<n>`. */
const zone = (offset: number) => (ms: number) => `d${Math.floor((ms + offset * HOUR) / DAY)}`;

const session = (at: number, habit: string, minutes: number, honey = 0): SessionEntry => ({ kind: 'session', at, habit, hour: null, credited: minutes * 60, honey: D(honey) });
const breather = (at: number, minutes: number, honey: number): BreatherEntry => ({ kind: 'breather', at, seconds: minutes * 60, honey: D(honey), released: D(1) });

/** Writing ☿ and Reading ☽, with `history`, the clock at `clock`. */
const played = (history: GameState['history'], clock: number): GameState => {
  const s = apply(apply({ ...initialState(), unsealed: ['Mercury'] }, { type: 'createHabit', name: 'Writing', planet: 'Mercury', at: 0 }), {
    type: 'createHabit',
    name: 'Reading',
    planet: 'Moon',
    at: 0,
  });
  return { ...s, history, clock };
};

describe('almanac', () => {
  it('totals each habit’s credited time from the history, breathers aside', () => {
    const s = played([session(0, 'h1', 25), breather(HOUR, 5, 9), session(2 * HOUR, 'h2', 50), session(3 * HOUR, 'h1', 40)], 4 * HOUR);
    const a = almanac(s, zone(0));
    expect(a.habits.map((h) => [h.name, h.planet, h.total])).toEqual([
      ['Writing', 'Mercury', 65 * 60],
      ['Reading', 'Moon', 50 * 60],
    ]);
  });

  it('buckets the last 7 and 30 days by the local day it is handed, oldest first', () => {
    const clock = 40 * DAY + 12 * HOUR;
    const s = played([session(31 * DAY, 'h1', 90), session(34 * DAY, 'h1', 10), session(38 * DAY, 'h1', 20), session(40 * DAY, 'h1', 30), session(40 * DAY + HOUR, 'h1', 5)], clock);
    const writing = almanac(s, zone(0)).habits[0]!;
    expect(writing.last7.map((s) => s / 60)).toEqual([10, 0, 0, 0, 20, 0, 35]);
    expect(writing.last30).toHaveLength(30);
    expect(writing.last30.reduce((a, b) => a + b, 0) / 60).toBe(155);
    expect(writing.today).toBe(35 * 60);
  });

  it('puts a session just before local midnight on that day, not the next', () => {
    // Five hours behind UTC: 04:59 UTC on day 10 is 23:59 on local day 9.
    const clock = 10 * DAY + 12 * HOUR;
    const s = played([session(10 * DAY + 5 * HOUR - 60_000, 'h1', 25)], clock);
    const writing = almanac(s, zone(-5)).habits[0]!;
    expect(writing.last7.map((s) => s / 60)).toEqual([0, 0, 0, 0, 0, 25, 0]);
    expect(writing.today).toBe(0);
  });

  it('lists sessions and breathers in order, with day, habit, credited time and honey', () => {
    const s = played([session(DAY + HOUR, 'h1', 25, 120), breather(2 * DAY, 5, 9)], 3 * DAY);
    expect(almanac(s, zone(0)).history).toEqual([
      { kind: 'session', at: DAY + HOUR, day: 'd1', habit: 'Writing', credited: 25 * 60, honey: D(120) },
      { kind: 'breather', at: 2 * DAY, day: 'd2', habit: null, credited: 0, honey: D(9) },
    ]);
  });

  it('lists a swarm with the jelly it paid, crediting no time to any habit', () => {
    const s = played([session(DAY, 'h1', 25, 120), { kind: 'swarm', at: 2 * DAY, jelly: D(17), swarms: 1 }], 3 * DAY);
    const a = almanac(s, zone(0));
    expect(a.history[1]).toEqual({ kind: 'swarm', at: 2 * DAY, day: 'd2', habit: null, credited: 0, honey: D(0), jelly: D(17) });
    expect(a.habits[0]!.total).toBe(25 * 60);
  });

  it('carries no intention until one is set', () => {
    expect(almanac(played([], 0), zone(0)).habits.map((h) => h.intention)).toEqual([null, null]);
  });
});

describe('setIntention', () => {
  const s = played([], 0);
  const set = (state: GameState, habit: string, minutes: number | null) => apply(state, { type: 'setIntention', habit, minutes, at: 0 });

  it('sets a daily minutes target per habit, and clears it with null', () => {
    const set60 = set(s, 'h1', 60);
    expect(almanac(set60, zone(0)).habits.map((h) => h.intention)).toEqual([60, null]);
    expect(almanac(set(set60, 'h1', null), zone(0)).habits.map((h) => h.intention)).toEqual([null, null]);
  });

  for (const minutes of [0, -5, 2.5, NaN, 24 * 60 + 1]) {
    it(`refuses ${minutes} minutes`, () => {
      expect(set(s, 'h1', minutes)).toBe(s);
    });
  }

  it('refuses an unknown habit', () => {
    expect(set(s, 'h9', 30)).toBe(s);
  });

  it('changes nothing in the hive, honey, Tide or rates', () => {
    // Built by hand, so its Grimoire is first brought up to what it shows (Tide).
    const rich = reveal({ ...s, honey: D(500), tide: D(7) });
    const after = set(rich, 'h1', 45);
    const { intentions: _i, ...rest } = after;
    const { intentions: _j, ...before } = rich;
    expect(rest).toEqual(before);
    expect(after.hive).toBe(rich.hive);
  });
});

describe('almanac with sessions on no habit (spec 14)', () => {
  it('lists a session with no habit as a session, credited but on no habit’s row', () => {
    const s = played([{ kind: 'session', at: DAY, habit: null, hour: null, credited: 25 * 60, honey: D(3) }], 2 * DAY);
    const a = almanac(s, zone(0));
    expect(a.history).toEqual([{ kind: 'session', at: DAY, day: 'd1', habit: null, credited: 25 * 60, honey: D(3) }]);
    expect(a.habits.map((h) => h.total)).toEqual([0, 0]);
    expect(a.stats.total).toBe(25 * 60);
  });
});

describe('almanac with archived habits', () => {
  it('lists an archived habit apart from the rows, its time still counted', () => {
    const s = apply(played([session(0, 'h1', 25), session(HOUR, 'h2', 50)], 2 * HOUR), { type: 'archiveHabit', habit: 'h1', at: 0 });
    const a = almanac(s, zone(0));
    expect(a.habits.map((h) => h.name)).toEqual(['Reading']);
    expect(a.archived.map((h) => [h.name, h.total])).toEqual([['Writing', 25 * 60]]);
    expect(a.history.map((r) => r.habit)).toEqual(['Writing', 'Reading']);
    expect(a.stats.total).toBe(75 * 60);
  });
});

describe('almanac stats', () => {
  // The clock at noon on day 40; sessions on days 5, 31, 34, 38 and two today, and one breather.
  const clock = 40 * DAY + 12 * HOUR;
  const history = [
    session(5 * DAY, 'h2', 120),
    session(31 * DAY, 'h1', 90),
    session(34 * DAY, 'h2', 10),
    breather(35 * DAY, 5, 9),
    session(38 * DAY, 'h1', 20),
    session(40 * DAY, 'h1', 30),
    session(40 * DAY + HOUR, 'h2', 5),
  ];
  const stats = almanac({ ...played(history, clock), planetTime: { Moon: 135 * 60, Sun: 140 * 60 } }, zone(0)).stats;

  it('totals all focus time, the last 7 local days’ and today’s, breathers aside', () => {
    expect([stats.total, stats.week, stats.today].map((s) => s / 60)).toEqual([275, 65, 35]);
  });

  it('counts the sessions and finds the longest', () => {
    expect(stats.sessions).toBe(6);
    expect(stats.longest).toBe(120 * 60);
  });

  it('gives the planet time per planet, in the planets’ order, leaving out a planet with none', () => {
    expect(stats.planets).toEqual([
      { planet: 'Sun', seconds: 140 * 60 },
      { planet: 'Moon', seconds: 135 * 60 },
    ]);
  });

  it('gives the 30 daily totals, oldest first, ending today', () => {
    expect(stats.days).toHaveLength(30);
    expect(stats.days[0]!.day).toBe('d11');
    expect(stats.days.at(-1)!.day).toBe('d40');
    expect(stats.days.slice(-10).map((d) => d.seconds / 60)).toEqual([90, 0, 0, 10, 0, 0, 0, 20, 0, 35]);
  });

  it('buckets the days by the local day it is handed', () => {
    // Five hours behind UTC: 04:59 UTC on day 10 is 23:59 on local day 9.
    const late = almanac(played([session(10 * DAY + 5 * HOUR - 60_000, 'h1', 25)], 10 * DAY + 12 * HOUR), zone(-5)).stats;
    expect(late.days.slice(-2).map((d) => d.seconds / 60)).toEqual([25, 0]);
    expect(late.today).toBe(0);
    expect(late.week).toBe(25 * 60);
  });

  it('is all zero before any session', () => {
    const empty = almanac(played([], 0), zone(0)).stats;
    expect(empty).toMatchObject({ total: 0, week: 0, today: 0, sessions: 0, longest: 0, planets: [] });
    expect(empty.days.every((d) => d.seconds === 0)).toBe(true);
  });
});
