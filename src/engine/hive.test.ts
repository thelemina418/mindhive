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

/** A game holding the cells `held` beside its four, each with the given yield, and `brood` bees, `soldiers` of them trained by a level 1 armoury: ground and broods no play reaches. */
function holding(held: Record<string, 1 | 4 | 8>, brood: number, soldiers = 0): GameState {
  const s = initialState(5);
  const cells = { ...s.map.cells };
  for (const [key, y] of Object.entries(held)) cells[key] = { ...cells[key]!, side: 'hive', hold: D(100), yield: y };
  return { ...s, map: { ...s.map, cells }, buildings: { ...s.buildings, armoury: { level: 1 } }, hive: { ...s.hive, ...broodOf(brood), trained: { ...s.hive.trained, soldiers } } };
}

describe('posts (spec 09, Bees, Places)', () => {
  it('fills the richest held cells first, then the nearest the Heart, then by key, at most 4 to a cell', () => {
    // 40 bees: 16 soldiers, 24 workers.
    // Held: 0,0 1,0 1,-1 (×1, level 0), 0,1 (×1, level 0), and 2,0 (×8), 2,-1 (×4), 1,1 (×4).
    const s = holding({ '2,0': 8, '2,-1': 4, '1,1': 4 }, 40.5, 16);
    expect(bees(s)).toEqual({ total: 40, workers: 24, builders: 0, soldiers: 16, nurses: 0, chandlers: 0, melissae: 0, scouts: 0 });
    const p = posts(s);
    expect(p['2,0']).toMatchObject({ workers: 4 });
    // The two ×4 cells, both at depth 2, by key: "1,1" before "2,-1".
    expect(p['1,1']).toMatchObject({ workers: 4 });
    expect(p['2,-1']).toMatchObject({ workers: 4 });
    // Then the ×1 cells: the Heart first, nearest, then those at depth 1 by key, until none is left.
    expect(p['0,0']).toMatchObject({ workers: 4 });
    expect(p['0,1']).toMatchObject({ workers: 4 });
    expect(p['1,-1']).toMatchObject({ workers: 4 });
    expect(p['1,0']?.workers ?? 0).toBe(0);
  });

  it('makes honey at the sum of the posted workers’ yields × 0.1/s', () => {
    const s = holding({ '2,0': 8, '2,-1': 4, '1,1': 4 }, 40.5, 16);
    // 4×8 + 4×4 + 4×4 + 12×1 = 76 yields, every cell at level 0.
    expect(honeyRate(s).toNumber()).toBeCloseTo(76 * 0.1, 10);
    // 4 workers × 4 × 0.1.
    expect(cellHoneyRate(s, '2,-1').toNumber()).toBeCloseTo(1.6, 10);
  });

  it('posts strikers on the held cells they strike from, across each edge', () => {
    // 400 bees on Propylaia, 28 of them soldiers, as many as the front has places, its 7 edges × 4. Every edge
    // takes its 4: from 1,-1 into 2,-2 and 2,-1 (8), from 1,0 into 2,-1, 2,0 and 1,1 (12), from 0,1 into 1,1 and 0,2 (8).
    // 372 workers: 4 in the places of each of the four cells, the 356 left crowding them, 89 to each.
    const p = posts(holding({}, 400, 28));
    expect(p['1,-1']).toEqual({ workers: 93, chandlers: 0, builders: 0, soldiers: 8, nurses: 0, melissae: 0, scouts: 0 });
    expect(p['1,0']).toEqual({ workers: 93, chandlers: 0, builders: 0, soldiers: 12, nurses: 0, melissae: 0, scouts: 0 });
    expect(p['0,1']).toEqual({ workers: 93, chandlers: 0, builders: 0, soldiers: 8, nurses: 0, melissae: 0, scouts: 0 });
    expect(p['0,0']).toEqual({ workers: 93, chandlers: 0, builders: 0, soldiers: 0, nurses: 0, melissae: 0, scouts: 0 });
  });

  it('posts the soldiers left over, who can beat no other cell, to crowd the edges of the first', () => {
    // 10 soldiers: 8 fill 1,1's places from 0,1 and 1,0; the 2 left can beat no cell alone, and crowd it, one to an edge.
    const p = posts(holding({}, 25, 10));
    expect([p['0,1']?.soldiers, p['1,0']?.soldiers, p['0,0']?.soldiers]).toEqual([5, 5, 0]);
  });

  it('crowds workers past every place onto the richest cells, none of them idle', () => {
    // 100 bees, 28 of them soldiers; 72 workers: 16 in the places of four ×1 cells, 14 more crowding each.
    const p = posts(holding({}, 100, 28));
    expect(p['0,0']).toMatchObject({ workers: 18 });
    expect(Object.values(p).reduce((n, c) => n + c.workers, 0)).toBe(72);
  });

  it('crowds the seven richest cells alone, each by its worth (spec 09, Honey)', () => {
    // Ten cells to work: ×8, ×4 twice, and seven ×1. 140 workers: 40 in the places, 100 over 8 + 4 + 4 + 1 × 4 = 20.
    const s = holding({ '2,0': 8, '2,-1': 4, '1,1': 4, '0,2': 1, '1,2': 1, '2,-2': 1 }, 140);
    const p = posts(s);
    expect(['2,0', '1,1', '2,-1', '0,0', '0,1', '1,-1', '1,0'].map((k) => p[k]?.workers)).toEqual([44, 24, 24, 9, 9, 9, 9]);
    expect(['0,2', '1,2', '2,-2'].map((k) => p[k]?.workers)).toEqual([4, 4, 4]);
    // Each past the places makes a quarter: (4 + 40 / 4) × 8, twice (4 + 20 / 4) × 4, four × (4 + 5 / 4) and three × 4.
    expect(honeyRate(s).toNumber()).toBeCloseTo((14 * 8 + 2 * 9 * 4 + 4 * 5.25 + 3 * 4) * 0.1, 9);
  });

  it('makes more honey with every worker more, and never less', () => {
    const s = (brood: number) => holding({ '2,0': 8, '2,-1': 4, '1,1': 4 }, brood);
    let before = honeyRate(s(12)).toNumber();
    for (let n = 13; n <= 200; n++) {
      const now = honeyRate(s(n)).toNumber();
      expect(now, `${n} workers`).toBeGreaterThan(before);
      before = now;
    }
  });

  it('is the same for the same state, and no cell’s workers fall between steps with no ground changing hands or level gained', () => {
    let s = holding({ '2,0': 8, '2,-1': 4 }, 20, 5);
    // structuredClone would strip the holds' Num type, so the same state is built twice.
    expect(posts(s)).toEqual(posts(holding({ '2,0': 8, '2,-1': 4 }, 20, 5)));
    expect(Object.values(posts(s)).reduce((n, p) => n + p.soldiers, 0)).toBe(5);
    let calm = 0;
    for (let i = 0; i < 3000; i++) {
      const next = advance(s, 1, 'focus');
      // Ground changing hands moves workers, and so does a cell rising a level (more worth).
      const levelsOf = (g: GameState) => JSON.stringify(Object.entries(g.levels).map(([k, l]) => [k, l.level]));
      if (held(next).join() === held(s).join() && levelsOf(next) === levelsOf(s)) {
        calm++;
        const before = posts(s);
        const after = posts(next);
        for (const [key, p] of Object.entries(before)) expect(after[key]?.workers ?? 0).toBeGreaterThanOrEqual(p.workers);
      }
      s = next;
    }
    expect(calm).toBeGreaterThan(2500);
  });

  it('never takes a soldier from a post when one more soldier is trained and the strike falls on the same cells', () => {
    // The same ground and bees each time, so only the soldiers change: largest remainder must not drop a post
    // as the total rises by one (the Alabama paradox). A cell joining or leaving the strike may move posts.
    const more = (n: number): GameState => holding({}, 4000, n);
    let before = posts(more(0));
    let struckBefore = Object.keys(strikes(more(0))).join();
    let compared = 0;
    for (let soldiers = 1; soldiers <= 40; soldiers++) {
      const s = more(soldiers);
      const after = posts(s);
      const struck = Object.keys(strikes(s)).join();
      if (struck === struckBefore) {
        compared++;
        for (const [key, p] of Object.entries(before)) expect(after[key]?.soldiers ?? 0).toBeGreaterThanOrEqual(p.soldiers);
      }
      [before, struckBefore] = [after, struck];
    }
    expect(compared).toBeGreaterThan(20);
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
