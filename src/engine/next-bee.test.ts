import { describe, expect, it } from 'vitest';
import { advance, bees, hatchingNow, heartOf, initialState, nextBee, shellOf } from './engine';

describe('nextBee (spec #400, A bee hatching is seen)', () => {
  it('grows toward the next whole bee as the hive plays, and the bee hatches when its time runs out', () => {
    let s = initialState(5);
    const each = 1 / hatchingNow(s);
    const start = bees(s).total;
    expect(nextBee(s)).toEqual({ grown: 0, seconds: each, each });
    // Half the time, in steps and the part of a step carried.
    s = advance(s, each / 2 - 0.5, 'focus');
    s = advance(s, 0.5, 'focus');
    expect(nextBee(s)!.grown).toBeCloseTo(0.5, 6);
    expect(nextBee(s)!.seconds).toBeCloseTo(each / 2, 6);
    // A breath short of its time: grown nearly full, no bee yet.
    const left = nextBee(s)!.seconds;
    s = advance(s, left - 0.25, 'focus');
    expect(bees(s).total).toBe(start);
    expect(nextBee(s)!.seconds).toBeCloseTo(0.25, 6);
    expect(nextBee(s)!.grown).toBeGreaterThan(0.99);
    // Its time out: the bee has hatched, and the next begins from nothing.
    s = advance(s, 0.25, 'focus');
    expect(bees(s).total).toBe(start + 1);
    expect(nextBee(s)!.grown).toBeCloseTo(0, 6);
    expect(nextBee(s)!.seconds).toBeCloseTo(each, 6);
  });

  it('reads on once the shell has fallen: a hive that stays on her plays on and hatches (spec 06, Between shells)', () => {
    const s = initialState(5);
    const heart = heartOf(shellOf(s));
    const taken = { ...s, map: { ...s.map, cells: { ...s.map.cells, [heart]: { ...s.map.cells[heart]!, side: 'hive' as const } } } };
    expect(nextBee(taken)).toEqual(nextBee(s));
  });
});
