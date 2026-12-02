import { describe, expect, it } from 'vitest';
import { absorbedShare, advance, canTarget, advanceTo, apply, goal, hiveRates, initialState, keyOf, type Action, type GameState, type Hex } from './engine';
import type { Num } from './num';

/**
 * Begins a focus session of `minutes` at `at` (ms) with no habit: it levels ☉
 * alone and gives the hive no Dignity (spec 14), so the worked examples' rates hold across sessions.
 */
const startFocus = (s: GameState, at: number, minutes: number | null = 25): GameState => apply(s, { type: 'beginFocus', habit: null, minutes, at });

const A: Hex = { q: 1, r: 0 };
const B: Hex = { q: 2, r: 0 };
/** A ring-1 qliphah beside A that does not border B: resistance 1e3. */
const BESIDE_A: Hex = { q: 1, r: -1 };
const K = keyOf(BESIDE_A);
/** Another ring-1 qliphah, beside the Heart only. */
const BESIDE_HEART: Hex = { q: -1, r: 0 };

const near = (a: Num | undefined, b: number, tol = 1e-6): boolean => a !== undefined && Math.abs(a.toNumber() - b) < tol;

const run = (s: GameState, ...actions: Action[]): GameState => actions.reduce(apply, s);
const place = (variety: 'Sol' | 'Luna', cell: Hex): Action => ({ type: 'place', variety, cell, at: 0 });
const target = (cell: Hex): Action => ({ type: 'target', cell, at: 0 });

/** Sol on B and Luna on A, targeting the qliphah beside A only: 0.252 qi/s diverted in focus. */
const puzzle = () => run(initialState(), place('Sol', B), place('Luna', A), target(BESIDE_A));

/**
 * The puzzle with every other qliphah Earth-locked, which neither glyph tints,
 * so the hive has nothing to target itself once BESIDE_A falls.
 */
function alone(): GameState {
  const s = puzzle();
  const cells = Object.fromEntries(
    Object.entries(s.hive.cells).map(([k, c]) => [k, c.kind === 'sealed' && k !== K ? { ...c, lock: 'Earth' as const } : c]),
  );
  return { ...s, hive: { ...s.hive, cells } };
}

describe('absorbing', () => {
  it('reports the share of a qliphah’s resistance absorbed, 0 before any', () => {
    expect(absorbedShare(puzzle(), BESIDE_A)).toBe(0);
    const s = advance(startFocus(puzzle(), 0, 90), 2000, 'focus');
    expect(absorbedShare(s, BESIDE_A)).toBeCloseTo(0.504);
    expect(absorbedShare(s, A)).toBe(0);
  });

  it('absorbs the diversion × seconds in visible focus', () => {
    const s = advance(startFocus(puzzle(), 0), 100, 'focus');
    expect(near(s.absorbed[K], 25.2)).toBe(true);
  });
});

/** The worked example in visible focus, as a 90-minute session with the clock started at 0. */
const focusing = () => advanceTo(startFocus(puzzle(), 0, 90), 0);

describe('conquering', () => {
  it('conquers the ring-1 qliphah after about 3 968 s of visible focus (1e3 at 0.252 qi/s)', () => {
    const before = advance(startFocus(puzzle(), 0, 90), 3968, 'focus');
    expect(before.hive.cells[K]!.kind).toBe('sealed');
    expect(near(before.absorbed[K], 999.936)).toBe(true);
    const after = advance(startFocus(puzzle(), 0, 90), 3969, 'focus');
    expect(after.hive.cells[K]).toEqual({ kind: 'open' });
    expect(after.hive.conquered).toEqual([K]);
  });

  it('leaves the cell open and placeable, the target and its absorbed qi gone, and rates from the new layout', () => {
    const s = advance(startFocus(alone(), 0, 90), 4000, 'focus');
    expect(s.hive.target).toBeNull();
    expect(s.absorbed).toEqual({});
    // A now borders three qliphoth (drain 15%): Luna passes 1.26 → 1.071 honey/s, nothing diverted.
    const rates = hiveRates(s);
    expect(near(rates.honey, 1.071)).toBe(true);
    expect(rates.diversion).toEqual({});
    expect(rates.byCell[keyOf(A)]!.drain).toBeCloseTo(0.15);
    const tended = apply(s, { type: 'endFocus', at: 4_000_000 });
    const placed = apply(tended, { type: 'remove', cell: A, at: 0 });
    expect(apply(placed, place('Luna', BESIDE_A)).hive.contents[K]).toEqual({ kind: 'glyph', planet: 'Moon', variety: 'Luna' });
  });

  it('carries no qi beyond the resistance over', () => {
    const s = advance(startFocus(alone(), 0, 90), 10_000, 'focus');
    expect(s.absorbed).toEqual({});
  });

  it('gives the same result in one advance or many small ones', () => {
    const once = advance(startFocus(alone(), 0, 90), 5000, 'focus');
    let many = startFocus(alone(), 0, 90);
    for (let i = 0; i < 500; i++) many = advance(many, 10, 'focus');
    expect(many.hive.conquered).toEqual([K]);
    // Up to 1000 / 0.252 s at 0.756 honey/s (3 000 honey), the rest at 1.071.
    const honey = 3000 + (5000 - 1000 / 0.252) * 1.071;
    expect(near(once.honey, honey, 1e-3)).toBe(true);
    expect(near(many.honey, honey, 1e-3)).toBe(true);
  });

  it('gives the same result across one large closed-app advanceTo gap', () => {
    const once = advanceTo(focusing(), 5000 * 1000);
    let many = focusing();
    for (let t = 50; t <= 5000; t += 50) many = advanceTo(many, t * 1000);
    expect(once.hive.conquered).toEqual([K]);
    expect(many.hive.conquered).toEqual([K]);
    expect(near(once.honey, many.honey.toNumber(), 1e-6)).toBe(true);
    expect(once.credited).toBe(5000);
  });

  it('progresses at ×2 in a breather, and not at all in tending or paused focus', () => {
    // Breather rates divert 0.36 qi/s, run ×2.
    expect(near(advance(puzzle(), 100, 'breather').absorbed[K], 72)).toBe(true);
    expect(advance(puzzle(), 100, 'tending').absorbed).toEqual({});
    const paused = apply(focusing(), { type: 'pause', at: 0 });
    expect(advanceTo(paused, 100_000).absorbed).toEqual({});
  });

  it('keeps an earlier qliphah’s absorbed qi when the target is switched, and resumes it', () => {
    const focused = advanceTo(focusing(), 1000 * 1000);
    const ended = apply(focused, { type: 'endFocus', at: 1000 * 1000 });
    const switched = apply(ended, target(BESIDE_HEART));
    expect(switched.hive.target).toEqual(BESIDE_HEART);
    expect(near(switched.absorbed[K], 252)).toBe(true);
    const back = advance(apply(switched, target(BESIDE_A)), 100, 'breather');
    expect(near(back.absorbed[K], 252 + 72)).toBe(true);
  });

  it('advances the Goal to Reach the ☿ sanctum after a ring-1 conquest', () => {
    const s = puzzle();
    expect(goal(s)).toBe('Conquer the shell beside the Heart');
    expect(goal(advance(startFocus(s, 0, 90), 4000, 'focus'))).toBe('Reach the ☿ sanctum');
  });
});

/** The worked example: a 90-minute visible session of `seconds`, ended at its last second. */
const session = (seconds: number, from: GameState = puzzle()): GameState =>
  apply(advance(startFocus(from, 0, 90), seconds, 'focus'), { type: 'endFocus', at: seconds * 1000 });

/** The conquest of the session report shown, or undefined without one. */
const conquestOf = (s: GameState) => (s.report?.kind === 'session' ? s.report.conquest : undefined);

describe('the session’s conquest', () => {
  it('reports the share of the target’s resistance gained while a target remains', () => {
    // 2 000 s at 0.252 qi/s: 504 of 1 000.
    const c = conquestOf(session(2000));
    expect(c?.conquered).toEqual([]);
    expect(c?.gained).toBeCloseTo(0.504);
  });

  it('counts only this session’s share, not what earlier sessions absorbed', () => {
    const c = conquestOf(session(1000, session(2000)));
    expect(c?.gained).toBeCloseTo(0.252);
  });

  it('reports the cell conquered, and no share once no target remains', () => {
    expect(conquestOf(session(4000, alone()))).toEqual({ gained: 0, conquered: [K], unsealed: [] });
  });

  it('reports the share of the next target the hive picked itself, after a conquest', () => {
    const c = conquestOf(session(4000));
    expect(c?.conquered).toEqual([K]);
    expect(c?.gained).toBeGreaterThan(0);
  });

  it('is null with no target and nothing conquered', () => {
    const untargeted = run(initialState(), place('Sol', B), place('Luna', A));
    expect(conquestOf(session(2000, untargeted))).toBeNull();
  });

  it('counts no breather’s absorption', () => {
    const breathed = advance(puzzle(), 100, 'breather');
    expect(conquestOf(session(1000, breathed))?.gained).toBeCloseTo(0.252);
  });

  describe('with hidden time', () => {
    /** An untimed session: `visible` seconds shown, then `hidden` seconds hidden (over 30 minutes: away time), then End focus, the report owed. */
    function owing(visible: number, hidden: number): GameState {
      let s = advance(startFocus(puzzle(), 0, null), visible, 'focus');
      s = apply(s, { type: 'hide', at: 0 });
      s = advance(s, hidden, 'focus');
      s = apply(s, { type: 'show', at: 0 });
      return apply(s, { type: 'endFocus', at: (visible + hidden) * 1000 });
    }
    const answer = (s: GameState, working: boolean) => apply(s, { type: 'answerHonesty', working, at: 0 });

    it('leaves out hidden time answered Not working', () => {
      expect(conquestOf(answer(owing(1000, 2000), false))?.gained).toBeCloseTo(0.252);
    });

    it('includes hidden time answered Working', () => {
      expect(conquestOf(answer(owing(1000, 2000), true))?.gained).toBeCloseTo(0.756);
    });

    it('reports the cell conquered when Working meets the resistance', () => {
      expect(conquestOf(answer(owing(2000, 2000), true))).toEqual({ gained: 0, conquered: [K], unsealed: [] });
    });
  });
});

/** The worked example in an untimed session, its clock started at 0. */
const untimed = () => advanceTo(startFocus(puzzle(), 0, null), 0);

/** `untimed` with the tab hidden from the start: a stretch over 30 minutes is away time. */
const hidden = () => apply(untimed(), { type: 'hide', at: 0 });

/** `s` brought to `seconds` and ended there. */
const endAt = (s: GameState, seconds: number) => apply(advanceTo(s, seconds * 1000), { type: 'endFocus', at: seconds * 1000 });

describe('conquest in hidden focus', () => {
  it('leaves absorbed unchanged and holds the diversion for the report', () => {
    const s = advanceTo(hidden(), 2000_000);
    expect(s.absorbed).toEqual({});
    const ended = endAt(s, 2000);
    expect(ended.absorbed).toEqual({});
    expect(near(ended.honesty?.diverted, 504)).toBe(true);
  });

  it('Working adds the held diversion to absorbed', () => {
    const ended = endAt(hidden(), 2000);
    const working = apply(ended, { type: 'answerHonesty', working: true, at: 2000_000 });
    expect(near(working.absorbed[K], 504)).toBe(true);
    expect(working.honesty).toBeNull();
  });

  it('Working conquers when the held diversion meets the resistance', () => {
    // Untimed, as `hidden`: the whole stretch past 30 minutes is away time.
    const hiddenAlone = apply(advanceTo(startFocus(alone(), 0, null), 0), { type: 'hide', at: 0 });
    const ended = apply(advanceTo(hiddenAlone, 5000 * 1000), { type: 'endFocus', at: 5000 * 1000 });
    expect(ended.hive.cells[K]!.kind).toBe('sealed');
    const working = apply(ended, { type: 'answerHonesty', working: true, at: 5000 * 1000 });
    expect(working.hive.cells[K]).toEqual({ kind: 'open' });
    expect(working.hive.conquered).toEqual([K]);
    expect(working.hive.target).toBeNull();
    expect(working.absorbed).toEqual({});
  });

  it('Not working drops the held diversion, leaving absorbed as before', () => {
    const ended = apply(advanceTo(hidden(), 5000 * 1000), { type: 'endFocus', at: 5000 * 1000 });
    const dropped = apply(ended, { type: 'answerHonesty', working: false, at: 5000 * 1000 });
    expect(dropped.absorbed).toEqual({});
    expect(dropped.hive.cells[K]!.kind).toBe('sealed');
    expect(dropped.hive.target).toEqual(BESIDE_A);
    expect(dropped.honesty).toBeNull();
  });

  it('never holds more than the target’s remaining resistance', () => {
    const ended = endAt(hidden(), 5000);
    expect(near(ended.honesty?.diverted, 1000)).toBe(true);
    expect(ended.hive.cells[K]!.kind).toBe('sealed');
    // Hidden focus keeps the diverting layout: honey is still made at 0.756/s.
    expect(near(ended.honesty?.held, 5000 * 0.756, 1e-3)).toBe(true);
  });

  it('caps the held diversion at what visible focus left unabsorbed', () => {
    const shown = advanceTo(untimed(), 1000 * 1000);
    const ended = endAt(apply(shown, { type: 'hide', at: 1000 * 1000 }), 4000);
    expect(near(ended.absorbed[K], 252)).toBe(true);
    expect(near(ended.honesty?.diverted, 748)).toBe(true);
  });

  it('adds mixed visible and hidden stretches correctly', () => {
    let s = advanceTo(untimed(), 1000 * 1000);
    s = advanceTo(apply(s, { type: 'hide', at: 1000 * 1000 }), 2900 * 1000);
    s = advanceTo(apply(s, { type: 'show', at: 2900 * 1000 }), 3400 * 1000);
    expect(near(s.absorbed[K], 252 + 126)).toBe(true);
    const ended = endAt(s, 3400);
    expect(near(ended.honesty?.diverted, 1900 * 0.252)).toBe(true);
    const working = apply(ended, { type: 'answerHonesty', working: true, at: 3400 * 1000 });
    expect(near(working.absorbed[K], 252 + 126 + 1900 * 0.252)).toBe(true);
    const dropped = apply(ended, { type: 'answerHonesty', working: false, at: 3400 * 1000 });
    expect(near(dropped.absorbed[K], 378)).toBe(true);
  });

  it('keeps the target while the report is owed, so the held diversion reaches it', () => {
    const ended = endAt(hidden(), 2000);
    expect(canTarget(ended, BESIDE_HEART)).toBe(false);
    expect(apply(ended, target(BESIDE_HEART))).toBe(ended);
    expect(apply(ended, { type: 'clearTarget', at: 100_000 })).toBe(ended);
    const answered = apply(ended, { type: 'answerHonesty', working: true, at: 2000_000 });
    expect(apply(answered, target(BESIDE_HEART)).hive.target).toEqual(BESIDE_HEART);
  });

  it('Working with no diversion held leaves absorbed untouched', () => {
    // The qliphah beside the Heart borders no glyph, so nothing is diverted into it.
    const aside = run(initialState(), place('Sol', B), place('Luna', A), target(BESIDE_HEART));
    const s = apply(advanceTo(startFocus(aside, 0, null), 0), { type: 'hide', at: 0 });
    const working = apply(endAt(s, 2000), { type: 'answerHonesty', working: true, at: 2000_000 });
    expect(working.credited).toBe(2000);
    expect(working.absorbed).toEqual({});
  });
});
