import { describe, expect, it } from 'vitest';
import { D } from './num';
import { almanac, apply, initialState, reveal, type BreatherEntry, type GameState, type SessionEntry } from './engine';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/** A host's local day in a zone `offset` hours from UTC, keyed as `d<n>`. */
const zone = (offset: number) => (ms: number) => `d${Math.floor((ms + offset * HOUR) / DAY)}`;

const session = (at: number, habit: string, minutes: number, honey = 0): SessionEntry => ({ kind: 'session', at, habit, credited: minutes * 60, honey: D(honey) });
const breather = (at: number, minutes: number, honey: number): BreatherEntry => ({ kind: 'breather', at, seconds: minutes * 60, honey: D(honey), released: D(1) });

/** Writing ☉ and Reading ☽, with `history`, the clock at `clock`. */
const played = (history: GameState['history'], clock: number): GameState => {
  const s = apply(apply(initialState(), { type: 'createHabit', name: 'Writing', planet: 'Sun', at: 0 }), {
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
      ['Writing', 'Sun', 65 * 60],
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
      { at: DAY + HOUR, day: 'd1', habit: 'Writing', credited: 25 * 60, honey: D(120) },
      { at: 2 * DAY, day: 'd2', habit: null, credited: 0, honey: D(9) },
    ]);
  });

  it('lists a swarm with the jelly it paid, crediting no time to any habit', () => {
    const s = played([session(DAY, 'h1', 25, 120), { kind: 'swarm', at: 2 * DAY, jelly: D(17), swarms: 1 }], 3 * DAY);
    const a = almanac(s, zone(0));
    expect(a.history[1]).toEqual({ at: 2 * DAY, day: 'd2', habit: null, credited: 0, honey: D(0), jelly: D(17) });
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
