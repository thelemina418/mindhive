import { describe, expect, it } from 'vitest';
import { advance, advanceTo, apply, initialState, keyOf, plannedBreather, reveal, sessionBreather, type Action, type GameState, type Hex, type Variety } from './engine';
import { D } from './num';
import { hiddenFocus, startFocus } from './focus.test-helper';

const A: Hex = { q: 1, r: 0 };
const B: Hex = { q: 2, r: 0 };
const C: Hex = { q: 3, r: 0 };
const W: Hex = { q: -1, r: 0 };

/** The opening hive with C opened and allowance for every starting variety, reached by editing only the hive. */
function opened(): GameState {
  const s = initialState();
  return {
    ...s,
    hive: {
      ...s.hive,
      maxRadius: 4,
      cells: { ...s.hive.cells, [keyOf(C)]: { kind: 'open' } },
      allowance: { planets: { Sun: 3, Moon: 3, Mercury: 2, Venus: 2 }, sigils: {} },
    },
  };
}

const place = (variety: Variety, cell: Hex): Action => ({ type: 'place', variety, cell, at: 0 });
const run = (s: GameState, ...actions: Action[]): GameState => actions.reduce(apply, s);

/**
 * Sol on B behind Luna on A, after drain: 1.008 honey/s and 0.54 Tide/s in
 * focus, 1.44 honey/s in a breather (×2: 2.88/s), and Samekh active at
 * strength 1 (Tide releases ×1.5).
 */
const lunaPuzzle = (): GameState => run(opened(), place('Sol', B), place('Luna', A));

/** Sol on A and Luna on W, apart: 1.6 honey/s after drain, and no Samekh. */
const apart = (): GameState => run(opened(), place('Sol', A), place('Luna', W));

/**
 * A visible 50-minute focus session from wall-clock 0, ended at 3 000 000 ms: 600 s banked.
 * With no habit, so it levels ☉ alone and gives the hive no Dignity (spec 14): its rates stay as laid out.
 */
function afterFocus(from: GameState): GameState {
  let s = advanceTo(apply(from, { type: 'beginFocus', habit: null, minutes: 50, at: 0 }), 0);
  s = apply(advanceTo(s, 3_000_000), { type: 'endFocus', at: 3_000_000 });
  return apply(s, { type: 'dismiss', at: 3_000_000 });
}

const T = 3_000_000;
const take = (s: GameState, at = T): GameState => apply(s, { type: 'takeBreather', at });

describe('taking the breather', () => {
  it('starts a breather of the banked length and consumes the banked one', () => {
    const s = take(afterFocus(lunaPuzzle()));
    expect(s.session.mode).toBe('breather');
    expect(s.banked).toBeNull();
    expect(s.breather?.length).toBe(600);
  });

  it('runs longer by the Resh factor while Resh is active: 600 s × 1.2', () => {
    // Hermes beside Luna: Resh (☿–☽) at strength 1, breather length +20%.
    const s = take(afterFocus(run(opened(), place('Sol', A), place('Luna', B), place('Hermes', C))));
    expect(s.breather?.length).toBe(720);
  });

  it('is refused with nothing banked, outside tending, or with honesty owed', () => {
    const none = apply(initialState(), { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 });
    expect(take(none)).toBe(none);
    const focusing = startFocus(afterFocus(lunaPuzzle()), T);
    expect(take(focusing)).toBe(focusing);
    // Revealed as play would have it, so the report's Away time entry is not new.
    const owed: GameState = reveal({ ...afterFocus(lunaPuzzle()), honesty: { awaySeconds: 60, held: D(1), tide: D(0), planets: { Sun: 60 }, dignity: {}, diverted: D(0), stone: D(0) } });
    expect(take(owed)).toBe(owed);
  });

  it('clears the shown report', () => {
    const s = advanceTo(startFocus(lunaPuzzle(), 0, 50), 0);
    const ended = apply(advanceTo(s, 3_000_000), { type: 'endFocus', at: 3_000_000 });
    expect(ended.report).not.toBeNull();
    expect(take(ended).report).toBeNull();
  });
});

describe('skipping the breather', () => {
  const skip = (s: GameState, at = T): GameState => apply(s, { type: 'skipBreather', at });

  it('forfeits the banked breather, staying in tending', () => {
    const s = skip(afterFocus(lunaPuzzle()));
    expect(s.banked).toBeNull();
    expect(s.session.mode).toBe('tending');
    expect(s.breather).toBeNull();
    expect(take(s)).toBe(s);
  });

  it('is refused with nothing banked, outside tending, or with honesty owed', () => {
    const none = apply(initialState(), { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 });
    expect(skip(none)).toBe(none);
    const focusing = startFocus(afterFocus(lunaPuzzle()), T);
    expect(skip(focusing)).toBe(focusing);
    // Revealed as play would have it, so the report's Away time entry is not new.
    const owed: GameState = reveal({ ...afterFocus(lunaPuzzle()), honesty: { awaySeconds: 60, held: D(1), tide: D(0), planets: { Sun: 60 }, dignity: {}, diverted: D(0), stone: D(0) } });
    expect(skip(owed)).toBe(owed);
  });
});

describe('during a breather', () => {
  it('makes ×2 the focus-layout honey plus the released Tide × Samekh, fixing none', () => {
    const before = afterFocus(lunaPuzzle());
    expect(before.tide.toNumber()).toBeCloseTo(1620);
    const s = advanceTo(take(before), T + 60_000);
    // 60 s: 2.88 honey/s × 60 = 172.8, plus 1620/600 × 60 = 162 Tide × 1.5 = 243.
    expect(s.honey.sub(before.honey).toNumber()).toBeCloseTo(415.8);
    expect(s.tide.toNumber()).toBeCloseTo(1458);
  });

  it('does not change credited time', () => {
    const before = afterFocus(lunaPuzzle());
    const s = advanceTo(take(before), T + 600_000);
    expect(s.credited).toBe(before.credited);
  });

  it('refuses placement and beginFocus', () => {
    const s = take(afterFocus(lunaPuzzle()));
    expect(apply(s, { type: 'remove', cell: A, at: T })).toBe(s);
    expect(apply(s, { type: 'beginFocus', habit: 'h1', minutes: 25, at: T })).toBe(s);
  });

  it('ignores endFocus, which is legal only in focus', () => {
    const s = take(afterFocus(lunaPuzzle()));
    expect(apply(s, { type: 'endFocus', at: T + 1000 })).toBe(s);
  });
});

describe('the end of a breather', () => {
  it('ends by itself in one large gap (a reopen), releasing the whole Tide store, and records the result', () => {
    const before = afterFocus(lunaPuzzle());
    const s = advanceTo(take(before), T + 5 * 3_600_000);
    expect(s.session.mode).toBe('tending');
    expect(s.breather).toBeNull();
    expect(s.tide.toNumber()).toBeCloseTo(0);
    // 600 s × 2.88 honey/s = 1728, plus 1620 Tide × 1.5 = 2430.
    expect(s.honey.sub(before.honey).toNumber()).toBeCloseTo(4158);
    expect(s.report).toMatchObject({ kind: 'breather', at: T + 600_000, seconds: 600 });
    expect(s.report && 'released' in s.report && s.report.released.toNumber()).toBeCloseTo(1620);
    const entry = s.history.at(-1)!;
    expect(entry).toMatchObject({ kind: 'breather', at: T + 600_000, seconds: 600 });
    expect('honey' in entry && entry.honey.toNumber()).toBeCloseTo(4158);
  });

  it('ends at the instant its length runs out, a fractional length included (a Resh bonus)', () => {
    // Taken at 7 620 000 ms, 816.566… s does not survive the ms round trip:
    // (at + 1000 × length − at) / 1000 falls just short of it.
    const length = 816.5662747460461;
    const at = 7_620_000;
    const s = take(advanceTo({ ...afterFocus(lunaPuzzle()), banked: length }, at), at);
    expect(s.breather?.length).toBe(length);
    const ended = advanceTo(s, at + length * 1000);
    expect(ended.session.mode).toBe('tending');
    expect(ended.breather).toBeNull();
  });

  it('gives the same totals over many small gaps', () => {
    const start = take(afterFocus(lunaPuzzle()));
    const once = advanceTo(start, T + 900_000);
    let many = start;
    for (let at = T; at <= T + 900_000; at += 7_777) many = advanceTo(many, at);
    many = advanceTo(many, T + 900_000);
    expect(many.honey.toNumber()).toBeCloseTo(once.honey.toNumber(), 6);
    expect(many.tide.toNumber()).toBeCloseTo(once.tide.toNumber(), 6);
    expect(many.history).toHaveLength(once.history.length);
    expect(many.report).toMatchObject({ kind: 'breather', at: T + 600_000, seconds: 600 });
  });

  it('gives the released Tide the Water bonus on top of Samekh, and the hive its bonus at ×2', () => {
    // Pisces 2: Water ×1.2, its ruler ♃ absent from the hive.
    const before: GameState = { ...afterFocus(lunaPuzzle()), zodiac: { Pisces: 2 } };
    const s = advanceTo(take(before), T + 600_000);
    // 600 s × 1.44 Water honey/s × 1.2 × 2 = 2073.6, plus 1620 Tide × 1.5 × 1.2 = 2916.
    expect(s.honey.sub(before.honey).toNumber()).toBeCloseTo(4989.6);
  });

  it('gives the released Tide no Fire bonus: raw qi gets it, the Tide does not', () => {
    // Aries 1: Fire ×1.1. Sol on A makes 1.6 raw qi/s, ×1.1 = 1.76, ×2 in the breather.
    const before: GameState = { ...afterFocus(apart()), tide: D(1800), zodiac: { Aries: 1 } };
    const s = advanceTo(take(before), T + 600_000);
    // 600 s × 1.76 × 2 = 2112, plus 1800 Tide × 1.
    expect(s.honey.sub(before.honey).toNumber()).toBeCloseTo(3912);
  });

  it('gives the released Tide the Queen honey multiplier: Tide reaching the Heart is honey made there', () => {
    // Honey multiplier 2: ×1.5 at the Heart, on the hive's honey and on the Tide alike.
    const before: GameState = { ...afterFocus(apart()), tide: D(1800), queen: { multiplier: 2 } };
    const s = advanceTo(take(before), T + 600_000);
    // 600 s × 1.6 honey/s × 1.5 × 2 = 2880, plus 1800 Tide × 1.5 = 2700.
    expect(s.honey.sub(before.honey).toNumber()).toBeCloseTo(5580);
    expect(s.hiveHoney.sub(before.hiveHoney).toNumber()).toBeCloseTo(5580);
  });

  it('releases Tide at ×1 without Samekh', () => {
    const before: GameState = { ...afterFocus(apart()), tide: D(1800) };
    const s = advanceTo(take(before), T + 600_000);
    // 600 s × 1.6 honey/s × 2 = 1920, plus 1800 Tide × 1.
    expect(s.honey.sub(before.honey).toNumber()).toBeCloseTo(3720);
    expect(s.tide.toNumber()).toBeCloseTo(0);
  });

  it('endBreather halfway pays half and leaves half the Tide stored', () => {
    const before = afterFocus(lunaPuzzle());
    let s = advanceTo(take(before), T + 300_000);
    s = apply(s, { type: 'endBreather', at: T + 300_000 });
    expect(s.session.mode).toBe('tending');
    expect(s.breather).toBeNull();
    expect(s.tide.toNumber()).toBeCloseTo(810);
    expect(s.honey.sub(before.honey).toNumber()).toBeCloseTo(2079);
    expect(s.report).toMatchObject({ kind: 'breather', at: T + 300_000, seconds: 300 });
    // Nothing more comes of the time after it.
    expect(advanceTo(s, T + 900_000).honey).toEqual(s.honey);
  });

  it('endBreather is refused outside a breather', () => {
    const s = afterFocus(lunaPuzzle());
    expect(apply(s, { type: 'endBreather', at: T })).toBe(s);
  });

  it('advance alone, outside a running breather, makes ×2 honey and credits nothing', () => {
    const s = lunaPuzzle();
    const after = advance(s, 100, 'breather');
    expect(after.honey.toNumber()).toBeCloseTo(288);
    expect(after.credited).toBe(0);
  });
});

describe('the breather a plan would bank', () => {
  it.each([
    [10, 300],
    [25, 300],
    [50, 600],
    [90, 900],
  ])('a timed plan of %i min banks %i s, by the banking rule', (minutes, seconds) => {
    expect(plannedBreather(minutes)).toEqual({ banks: seconds });
  });

  it('a timed session run past its plan banks for the time run', () => {
    expect(plannedBreather(25, 50 * 60)).toEqual({ banks: 600 });
  });

  it('an untimed plan banks one after 10 minutes, then the running estimate', () => {
    expect(plannedBreather(null)).toEqual({ after: 600 });
    expect(plannedBreather(null, 599)).toEqual({ after: 600 });
    expect(plannedBreather(null, 600)).toEqual({ banks: 300 });
    expect(plannedBreather(null, 3000)).toEqual({ banks: 600 });
  });
});

describe('the breather the session under way would bank', () => {
  it('counts the credited, trusted time only: held away time waits for the honesty answer', () => {
    const hidden = hiddenFocus(initialState(), 0);
    expect(sessionBreather(hidden)).toEqual({ after: 600 });
    expect(sessionBreather(apply(hidden, { type: 'show', at: 0 }))).toEqual({ after: 600 });
  });

  it('counts visible focus time', () => {
    expect(sessionBreather(advance(startFocus(initialState(), 0, null), 3000, 'focus'))).toEqual({ banks: 600 });
  });

  it('is none outside focus', () => {
    expect(sessionBreather(initialState())).toBeNull();
  });
});

