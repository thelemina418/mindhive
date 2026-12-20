import { describe, expect, it } from 'vitest';
import { initialState, type GameState, type Side } from '../engine/engine';
import { flickered, FLICKER_MINUTES } from './flicker';

/** A new game (seed 5) at `credited` seconds with `cell` on `side`: the sides one second of play leaves, set by hand. */
const at = (credited: number, cell: string, side: Side): GameState => {
  const s = initialState(5);
  return { ...s, credited, map: { ...s.map, cells: { ...s.map.cells, [cell]: { ...s.map.cells[cell]!, side } } } };
};

const CELL = '2,0';

describe('flicker (spec 06, Settled)', () => {
  it('is a window of 10 credited minutes', () => {
    expect(FLICKER_MINUTES).toBe(10);
  });

  it('counts a cell the hive takes and loses back within the window', () => {
    const took = flickered(new Map(), at(1000, CELL, 'shell'), at(1001, CELL, 'hive'));
    expect(took.flicker).toEqual([]);
    const lost = flickered(took.taken, at(1500, CELL, 'hive'), at(1601, CELL, 'shell'));
    expect(lost.flicker).toEqual([{ cell: CELL, taken: 1001 / 3600, lost: 1601 / 3600 }]);
  });

  it('doesn’t count one lost back later than the window', () => {
    const took = flickered(new Map(), at(1000, CELL, 'shell'), at(1001, CELL, 'hive'));
    expect(flickered(took.taken, at(1601, CELL, 'hive'), at(1602, CELL, 'shell')).flicker).toEqual([]);
  });

  it('doesn’t count a cell lost that it never saw taken, and forgets one once lost', () => {
    expect(flickered(new Map(), at(10, CELL, 'hive'), at(11, CELL, 'shell')).flicker).toEqual([]);
    const took = flickered(new Map(), at(1000, CELL, 'shell'), at(1001, CELL, 'hive'));
    const lost = flickered(took.taken, at(1001, CELL, 'hive'), at(2000, CELL, 'shell'));
    expect(lost.taken.has(CELL)).toBe(false);
  });

  it('doesn’t count the swarm: a new map loses no cell, and forgets those taken on the last', () => {
    const took = flickered(new Map(), at(1000, CELL, 'shell'), at(1001, CELL, 'hive'));
    const fell = at(1200, CELL, 'shell');
    const swarmed = flickered(took.taken, at(1199, CELL, 'hive'), { ...fell, map: { ...fell.map, seed: fell.map.seed + 1 } });
    expect(swarmed.flicker).toEqual([]);
    expect(swarmed.taken.size).toBe(0);
  });
});
