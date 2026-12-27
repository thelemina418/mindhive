import { describe, expect, it } from 'vitest';
import { advance, fallen, fallsIn, front, notches, initialState } from './engine';
import { D } from './num';
import { army, crafted, held, lastCell, propylaiaHold, STING, unmarked } from './ground.test-helper';

describe('the front (spec 02, The simulation, step 3)', () => {
  it('finds the front: the shell’s cells beside the hive’s', () => {
    // The hive holds 0,0 1,0 1,-1 0,1; beside them on Lilith's ground (0,-1, -1,1, -1,2 and 1,-2 are off its formation) are five cells.
    expect([...front(initialState(5, 'lilith'))].sort()).toEqual(['0,2', '1,1', '2,-1', '2,-2', '2,0']);
  });

  it('reads the front the same on Propylaia: its cells beside a new game’s', () => {
    expect([...front(initialState(5))].sort()).toEqual(['0,2', '1,1', '2,-1', '2,-2', '2,0']);
  });
});

describe('strike, take and recover (spec 02, The tended hive, Each step 3–5)', () => {
  // Propylaia's cells at depth 2, each recovering 0.25% of its full hold a second.
  const full = propylaiaHold(2);

  it('strikes a cell and lets it recover 0.25% of its full hold, in one step', () => {
    // 8 soldiers of a level 1 armoury, across both edges into 1,1 from cells at level 0: 8 × 1.08 a second.
    const s = advance(army(crafted({ '1,1': { hold: D(600) } }, 20, 'propylaia'), 8), 1, 'focus');
    expect(s.map.cells['1,1']!.hold.toNumber()).toBeCloseTo(600 - 8 * STING + 0.0025 * full, 9);
  });

  it('recovers the shell’s cells up to their full hold and no further', () => {
    // No bees: nothing strikes. 2,0 at 600 gains its second's; 2,-1 a point short stops at its full hold.
    const s = advance(crafted({ '2,0': { hold: D(600) }, '2,-1': { hold: D(full - 1) } }, 0, 'propylaia'), 1, 'focus');
    expect(s.map.cells['2,0']!.hold.toNumber()).toBeCloseTo(600 + 0.0025 * full, 9);
    expect(s.map.cells['2,-1']!.hold.toNumber()).toBeCloseTo(full, 9);
  });

  it('takes a cell whose hold reaches 0, at the hive’s full hold', () => {
    const s = advance(army(crafted({ '1,1': { hold: D(5) } }, 20, 'propylaia'), 8), 1, 'focus');
    expect(s.map.cells['1,1']).toMatchObject({ side: 'hive' });
    expect(s.map.cells['1,1']!.hold.toNumber()).toBe(100);
  });

  it('grows the hive’s ground over an advance, an armoury’s first 5 soldiers outstriking the shell’s recovery', () => {
    const start = army(initialState(5), 5);
    const s = advance(start, 3600, 'focus');
    expect(held(s).length).toBeGreaterThan(held(start).length);
  });

  it('with nothing marked, stays fallen when the shell’s heart is taken, and later time gives it back no cell', () => {
    const s = advance(unmarked(lastCell('propylaia')), 1, 'focus');
    expect(fallen(s)).toBe(true);
    const later = advance(s, 3600, 'focus');
    expect(fallen(later)).toBe(true);
    expect(later.ladder.defeats).toEqual(s.ladder.defeats);
    expect(Object.values(later.map.cells).filter((c) => c.side === 'shell')).toEqual([]);
    expect(later.credited).not.toEqual(s.credited);
  });

  it('gives the same map for one advance as for many', () => {
    const start = army(initialState(5), 5);
    const one = advance(start, 1800, 'focus');
    let many = start;
    for (let t = 0; t < 1800; t += 0.7) many = advance(many, Math.min(0.7, 1800 - t), 'focus');
    expect(many.map).toEqual(one.map);
    expect(many.hive).toEqual(one.hive);
    expect(held(one).length).toBeGreaterThan(4);
  });
});

describe('notches (spec 02, The contest)', () => {
  it('cuts 1 when strike ÷ recovery ≤ 1, 2 up to 3, 3 past it, and none when not struck', () => {
    expect(notches(0, 6)).toBe(0);
    expect(notches(3, 6)).toBe(1);
    expect(notches(6, 6)).toBe(1);
    expect(notches(6.1, 6)).toBe(2);
    expect(notches(18, 6)).toBe(2);
    expect(notches(18.1, 6)).toBe(3);
  });

  it('counts the steps to fall: struck, then recovering after each strike that leaves it standing', () => {
    // 100 struck 30, recovering 10: 70, 80 → 50, 60 → 30, 40 → 10, 20 → falls on the 5th strike.
    expect(fallsIn(100, 30, 10)).toBe(5);
    expect(fallsIn(100, 10, 10)).toBeNull();
    expect(fallsIn(5, 6, 10)).toBe(1);
  });
});
