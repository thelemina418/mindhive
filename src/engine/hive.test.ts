import { describe, expect, it } from 'vitest';
import { advance, bees, cellHoneyRate, HEART, honeyRate, initialState, neighbours, posts, strikes, type GameState } from './engine';
import { D } from './num';
import { budget } from '../test-budget';
import { broodOf, held, LILITH } from './ground.test-helper';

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
    for (const key of [HEART, ...neighbours(LILITH, HEART)]) expect(s.map.cells[key]!.side).toBe('hive');
  });
});

/** A game holding the cells `held` beside its four, each with the given yield, and `brood` bees with no builders kept: ground and broods no play reaches. */
function holding(held: Record<string, 1 | 4 | 8>, brood: number): GameState {
  const s = initialState(5);
  const cells = { ...s.map.cells };
  for (const [key, y] of Object.entries(held)) cells[key] = { ...cells[key]!, side: 'hive', hold: D(100), yield: y };
  return { ...s, map: { ...s.map, cells }, hive: { ...s.hive, ...broodOf(brood) } };
}

describe('posts (spec 02, Posts)', () => {
  it('fills the richest held cells first, then the nearest the Heart, then by key, at most 4 to a cell', () => {
    // 40 bees, no builders kept: 16 soldiers (40%, under the 38 the front can use: 7 edges × 4 + 10), 24 workers.
    // Held: 0,0 1,0 1,-1 0,1 (×1, level 0) and 2,0 (×8), 2,-1 (×4), 1,1 (×4).
    const s = holding({ '2,0': 8, '2,-1': 4, '1,1': 4 }, 40.5);
    expect(bees(s)).toEqual({ total: 40, workers: 24, builders: 0, soldiers: 16, nurses: 0, champions: 0 });
    const p = posts(s);
    expect(p['2,0']).toMatchObject({ workers: 4, waiting: 0 });
    // The two ×4 cells, both at depth 2, by key: "1,1" before "2,-1".
    expect(p['1,1']).toMatchObject({ workers: 4, waiting: 0 });
    expect(p['2,-1']).toMatchObject({ workers: 4, waiting: 0 });
    // Then the ×1 cells: the Heart first, nearest, then those at depth 1 by key: "0,1", "1,-1"; none are left for "1,0".
    expect(p['0,0']).toMatchObject({ workers: 4, waiting: 0 });
    expect(p['0,1']).toMatchObject({ workers: 4, waiting: 0 });
    expect(p['1,-1']).toMatchObject({ workers: 4, waiting: 0 });
    expect(p['1,0']).toBeUndefined();
  });

  it('makes honey at the sum of the posted workers’ yields × 0.1/s', () => {
    const s = holding({ '2,0': 8, '2,-1': 4, '1,1': 4 }, 40.5);
    // 4×8 + 4×4 + 4×4 + 12×1 = 76 yields, every cell at level 0.
    expect(honeyRate(s).toNumber()).toBeCloseTo(76 * 0.1, 10);
    // 4 workers × 4 × 0.1.
    expect(cellHoneyRate(s, '2,-1').toNumber()).toBeCloseTo(1.6, 10);
  });

  it('posts strikers beside the cells they strike, in proportion to their share, on the shallowest hive cell beside it', () => {
    // 400 bees: 160 soldiers by the share, capped at the 38 the front can use (edges 0,2 1, 1,1 2, 2,-1 2, 2,-2 1,
    // 2,0 1: 7 × 4 + 10). They strike 2,-1 (60%), 1,1 (25%) and 0,2 (15%, first of the rest by key): 22.8, 9.5 and
    // 5.7, whole by largest remainder: 23, 9 and 6. 2,-1's post is 1,-1 (before 1,0 by key); 1,1's is 0,1 (before
    // 1,0); 0,2's is 0,1, its only hive cell beside it. 362 workers: 4 on each ×1 cell, 346 waiting at the Heart.
    const s = holding({}, 400);
    const cells = { ...s.map.cells, '2,-1': { ...s.map.cells['2,-1']!, hold: D(10) }, '1,1': { ...s.map.cells['1,1']!, hold: D(500) } };
    const p = posts({ ...s, map: { ...s.map, cells } });
    expect(p['1,-1']).toEqual({ workers: 4, builders: 0, soldiers: 23, waiting: 0, nurses: 0 });
    expect(p['0,1']).toEqual({ workers: 4, builders: 0, soldiers: 15, waiting: 0, nurses: 0 });
    expect(p['1,0']).toEqual({ workers: 4, builders: 0, soldiers: 0, waiting: 0, nurses: 0 });
    expect(p['0,0']).toEqual({ workers: 4, builders: 0, soldiers: 0, waiting: 346, nurses: 0 });
    expect(Object.values(p).reduce((n, x) => n + x.soldiers, 0)).toBe(38);
  });

  it('sends workers past every cell’s cap to wait at the Heart', () => {
    // 100 bees: 40 soldiers by the share, capped at the 38 the front can use; 62 workers, of whom four ×1 cells take 16.
    const p = posts(holding({}, 100));
    expect(p['0,0']).toMatchObject({ workers: 4, waiting: 46 });
  });

  it('is the same for the same state, and no cell’s workers fall between steps with no ground changing hands or level gained', () => {
    let s = holding({ '2,0': 8, '2,-1': 4 }, 20);
    // structuredClone would strip the holds' Num type, so the same state is built twice.
    expect(posts(s)).toEqual(posts(holding({ '2,0': 8, '2,-1': 4 }, 20)));
    // 20 bees: 8 soldiers (40%), under the 42 the front can use.
    expect(Object.values(posts(s)).reduce((n, p) => n + p.soldiers, 0)).toBe(8);
    let calm = 0;
    for (let i = 0; i < 3000; i++) {
      const next = advance(s, 1, 'focus');
      // A comb deployed moves workers onto its cell, as ground changing hands does, and so does a cell rising a level (more room, more worth).
      const levelsOf = (g: GameState) => JSON.stringify(Object.entries(g.levels).map(([k, l]) => [k, l.level]));
      if (held(next).join() === held(s).join() && next.buildings === s.buildings && levelsOf(next) === levelsOf(s)) {
        calm++;
        const before = posts(s);
        const after = posts(next);
        for (const [key, p] of Object.entries(before)) expect(after[key]?.workers ?? 0).toBeGreaterThanOrEqual(p.workers);
      }
      s = next;
    }
    expect(calm).toBeGreaterThan(2500);
  });

  it('never takes a soldier from a post when one more soldier hatches and the strike falls on the same cells', () => {
    // The same ground at every brood, so only the soldiers change: largest remainder must not drop a post
    // as the total rises by one (the Alabama paradox). A cell joining or leaving the strike may move posts.
    let before = posts(holding({}, 400));
    let struckBefore = Object.keys(strikes(holding({}, 400))).join();
    let compared = 0;
    for (let brood = 401; brood <= 1400; brood++) {
      const s = holding({}, brood);
      const after = posts(s);
      const struck = Object.keys(strikes(s)).join();
      if (struck === struckBefore) {
        compared++;
        for (const [key, p] of Object.entries(before)) expect(after[key]?.soldiers ?? 0).toBeGreaterThanOrEqual(p.soldiers);
      }
      [before, struckBefore] = [after, struck];
    }
    expect(compared).toBeGreaterThan(900);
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
