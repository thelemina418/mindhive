import { describe, expect, it } from 'vitest';
import { absorbedShare, advance, advanceTo, apply, goal, hiveRates, initialState, keyOf, type Action, type GameState, type Hex } from './engine';
import type { Num } from './num';
import { startFlow } from './flow.test-helper';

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

/** Sol on B and Luna on A, targeting the qliphah beside A only: 0.252 qi/s diverted in flow. */
const puzzle = () => run(initialState(), place('Sol', B), place('Luna', A), target(BESIDE_A));

describe('absorbing', () => {
  it('reports the share of a qliphah’s resistance absorbed, 0 before any', () => {
    expect(absorbedShare(puzzle(), BESIDE_A)).toBe(0);
    const s = advance(startFlow(puzzle(), 0, 90), 2000, 'flow');
    expect(absorbedShare(s, BESIDE_A)).toBeCloseTo(0.504);
    expect(absorbedShare(s, A)).toBe(0);
  });

  it('absorbs the diversion × seconds in visible flow', () => {
    const s = advance(startFlow(puzzle(), 0), 100, 'flow');
    expect(near(s.absorbed[K], 25.2)).toBe(true);
  });
});

/** The worked example in visible flow, as a 90-minute session with the clock started at 0. */
const flowing = () => advanceTo(startFlow(puzzle(), 0, 90), 0);

describe('conquering', () => {
  it('conquers the ring-1 qliphah after about 3 968 s of visible flow (1e3 at 0.252 qi/s)', () => {
    const before = advance(startFlow(puzzle(), 0, 90), 3968, 'flow');
    expect(before.hive.cells[K]!.kind).toBe('sealed');
    expect(near(before.absorbed[K], 999.936)).toBe(true);
    const after = advance(startFlow(puzzle(), 0, 90), 3969, 'flow');
    expect(after.hive.cells[K]).toEqual({ kind: 'open' });
    expect(after.hive.conquered).toEqual([K]);
  });

  it('leaves the cell open and placeable, the target and its absorbed qi gone, and rates from the new layout', () => {
    const s = advance(startFlow(puzzle(), 0, 90), 4000, 'flow');
    expect(s.hive.target).toBeNull();
    expect(s.absorbed).toEqual({});
    // A now borders three qliphoth (drain 15%): Luna passes 1.26 → 1.071 honey/s, nothing diverted.
    const rates = hiveRates(s);
    expect(near(rates.honey, 1.071)).toBe(true);
    expect(rates.diversion).toEqual({});
    expect(rates.byCell[keyOf(A)]!.drain).toBeCloseTo(0.15);
    const tended = apply(s, { type: 'endFlow', at: 4_000_000 });
    const placed = apply(tended, { type: 'remove', cell: A, at: 0 });
    expect(apply(placed, place('Luna', BESIDE_A)).hive.contents[K]).toEqual({ kind: 'glyph', planet: 'Moon', variety: 'Luna' });
  });

  it('carries no qi beyond the resistance over', () => {
    const s = advance(startFlow(puzzle(), 0, 90), 10_000, 'flow');
    expect(s.absorbed).toEqual({});
  });

  it('gives the same result in one advance or many small ones', () => {
    const once = advance(startFlow(puzzle(), 0, 90), 5000, 'flow');
    let many = startFlow(puzzle(), 0, 90);
    for (let i = 0; i < 500; i++) many = advance(many, 10, 'flow');
    expect(many.hive.conquered).toEqual([K]);
    // Up to 1000 / 0.252 s at 0.756 honey/s (3 000 honey), the rest at 1.071.
    const honey = 3000 + (5000 - 1000 / 0.252) * 1.071;
    expect(near(once.honey, honey, 1e-3)).toBe(true);
    expect(near(many.honey, honey, 1e-3)).toBe(true);
  });

  it('gives the same result across one large closed-app advanceTo gap', () => {
    const once = advanceTo(flowing(), 5000 * 1000);
    let many = flowing();
    for (let t = 50; t <= 5000; t += 50) many = advanceTo(many, t * 1000);
    expect(once.hive.conquered).toEqual([K]);
    expect(many.hive.conquered).toEqual([K]);
    expect(near(once.honey, many.honey.toNumber(), 1e-6)).toBe(true);
    expect(once.credited).toBe(5000);
  });

  it('progresses at ×2 in a breather, and not at all in tending, paused flow or hidden flow', () => {
    // Breather rates divert 0.36 qi/s, run ×2.
    expect(near(advance(puzzle(), 100, 'breather').absorbed[K], 72)).toBe(true);
    expect(advance(puzzle(), 100, 'tending').absorbed).toEqual({});
    const paused = apply(flowing(), { type: 'pause', at: 0 });
    expect(advanceTo(paused, 100_000).absorbed).toEqual({});
    const hidden = apply(flowing(), { type: 'hide', at: 0 });
    expect(advanceTo(hidden, 100_000).absorbed).toEqual({});
  });

  it('keeps an earlier qliphah’s absorbed qi when the target is switched, and resumes it', () => {
    const flowed = advanceTo(flowing(), 1000 * 1000);
    const ended = apply(flowed, { type: 'endFlow', at: 1000 * 1000 });
    const switched = apply(ended, target(BESIDE_HEART));
    expect(switched.hive.target).toEqual(BESIDE_HEART);
    expect(near(switched.absorbed[K], 252)).toBe(true);
    const back = advance(apply(switched, target(BESIDE_A)), 100, 'breather');
    expect(near(back.absorbed[K], 252 + 72)).toBe(true);
  });

  it('advances the Goal to Reach the ☿ sanctum after a ring-1 conquest', () => {
    const s = puzzle();
    expect(goal(s)).toBe('Conquer the shell beside the Heart');
    expect(goal(advance(startFlow(s, 0, 90), 4000, 'flow'))).toBe('Reach the ☿ sanctum');
  });
});
