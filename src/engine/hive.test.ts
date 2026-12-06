import { describe, expect, it } from 'vitest';
import { advance, bees, cellHoneyRate, honeyRate, initialState, posts, type GameState } from './engine';
import { D } from './num';
import { budget } from '../test-budget';

const HOUR = 3600;

describe('the hive plays itself (spec 02, The simulation)', () => {
  it('grows its brood over an 8-hour advance, honey per second above 0 throughout', () => {
    let s = initialState(5);
    const start = bees(s).total;
    for (let h = 0; h < 8; h++) {
      expect(honeyRate(s).toNumber()).toBeGreaterThan(0);
      s = advance(s, HOUR, 'focus');
    }
    expect(bees(s).total).toBeGreaterThan(start);
    expect(honeyRate(s).toNumber()).toBeGreaterThan(0);
  });
});

/** A game holding the cells `held` beside its four, as no play reaches yet (strike is a later ticket), each with the given yield. */
function holding(held: Record<string, 1 | 4 | 8>, brood: number): GameState {
  const s = initialState(5);
  const cells = { ...s.map.cells };
  for (const [key, y] of Object.entries(held)) cells[key] = { ...cells[key]!, side: 'hive', hold: D(100), yield: y };
  return { ...s, map: { ...s.map, cells }, hive: { ...s.hive, brood } };
}

describe('posts (spec 02, Posts)', () => {
  it('fills the richest held cells first, ties by key, at most 4 to a cell, the rest waiting at the Heart', () => {
    // 40 bees: 14 soldiers, 26 workers. Held: 0,0 1,0 1,-1 0,1 (×1) and 2,0 (×8), 2,-1 (×4), 1,1 (×4).
    const s = holding({ '2,0': 8, '2,-1': 4, '1,1': 4 }, 40.5);
    expect(bees(s)).toEqual({ total: 40, workers: 26, soldiers: 14 });
    const p = posts(s);
    expect(p['2,0']).toEqual({ workers: 4, soldiers: 0, waiting: 0 });
    expect(p['1,1']).toEqual({ workers: 4, soldiers: 0, waiting: 0 });
    expect(p['2,-1']).toEqual({ workers: 4, soldiers: 0, waiting: 0 });
    // Then the ×1 cells by key: "0,0", "0,1", "1,-1", "1,0".
    expect(p['0,0']).toEqual({ workers: 4, soldiers: 0, waiting: 0 });
    expect(p['0,1']).toEqual({ workers: 4, soldiers: 0, waiting: 0 });
    expect(p['1,-1']).toEqual({ workers: 4, soldiers: 0, waiting: 0 });
    expect(p['1,0']).toEqual({ workers: 2, soldiers: 0, waiting: 0 });
  });

  it('makes honey at the sum of the posted workers’ yields × 0.03/s', () => {
    const s = holding({ '2,0': 8, '2,-1': 4, '1,1': 4 }, 40.5);
    // 4×8 + 4×4 + 4×4 + 14×1 = 78 yields.
    expect(honeyRate(s).toNumber()).toBeCloseTo(78 * 0.03, 10);
    expect(cellHoneyRate(s, '2,-1').toNumber()).toBeCloseTo(0.48, 10);
  });

  it('sends workers past every cell’s cap to wait at the Heart', () => {
    // 100 bees: 35 soldiers, 65 workers; four ×1 cells take 16.
    const p = posts(holding({}, 100));
    expect(p['0,0']).toEqual({ workers: 4, soldiers: 0, waiting: 49 });
  });

  it('is the same for the same state, and no cell’s workers fall from one step to the next', () => {
    let s = holding({ '2,0': 8, '2,-1': 4 }, 20);
    expect(posts(s)).toEqual(posts(structuredClone(s)));
    for (let i = 0; i < 3000; i++) {
      const next = advance(s, 1, 'focus');
      const before = posts(s);
      const after = posts(next);
      for (const [key, p] of Object.entries(before)) expect(after[key]!.workers).toBeGreaterThanOrEqual(p.workers);
      s = next;
    }
  });
});

describe('time in the simulation', () => {
  it('gives the same state for one advance as for many, fractions of a second included', () => {
    const one = advance(initialState(5), 2 * HOUR, 'focus');
    let many = initialState(5);
    for (let t = 0; t < 2 * HOUR; t += 0.3) many = advance(many, Math.min(0.3, 2 * HOUR - t), 'focus');
    expect(many.hive).toEqual(one.hive);
    expect(many.honey.eq(one.honey)).toBe(true);
  });

  it('changes nothing but the clock in tending', () => {
    const s = initialState(5);
    expect(advance(s, HOUR, 'tending')).toBe(s);
  });

  it('runs 8 simulated hours in under a second', () => {
    const t = performance.now();
    advance(initialState(5), 8 * HOUR, 'focus');
    expect(performance.now() - t).toBeLessThan(budget(1000));
  });
});
