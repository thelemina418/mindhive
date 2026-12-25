import { describe, expect, it } from 'vitest';
import { advanceTo, bees, combOf, freeCell, stopped, type GameState } from '../engine/engine';
import { acted, habited } from '../engine/cadence.test-helper';
import { alsoHeld, crafted, raised } from '../engine/ground.test-helper';
import { D } from '../engine/num';
import { combFor, tend } from './cycle';

describe('the plain player’s tending (spec 09, The plain player)', () => {
  it('puts the nurses alone in the training queue, wants all of every caste, and changes no other order', () => {
    const s: GameState = { ...advanceTo(habited(), 0), honey: D(0) };
    const t = tend(s, 0);
    expect(t).toEqual({ ...s, orders: { ...s.orders, queue: ['nurses'] } });
    expect(tend(t, 0)).toBe(t);
    // A queue set otherwise is set back.
    expect(tend(acted(t, { type: 'setQueue', queue: ['soldiers', 'nurses'], at: 0 }), 0).orders.queue).toEqual(['nurses']);
  });

  it('moves a building only when its cell is lost, to where a new one would stand', () => {
    const s = tend(raised(alsoHeld(habited(), '2,0', '1,1'), { armoury: 2, lodge: 1 }), 0);
    expect(tend(s, 0)).toBe(s);
    const cell = s.buildings.armoury.cell!;
    const lost = { ...s, map: { ...s.map, cells: { ...s.map.cells, [cell]: { ...s.map.cells[cell]!, side: 'shell' as const } } } };
    const to = freeCell(lost)!;
    const t = tend(lost, 0);
    expect(t.buildings).toEqual({ ...s.buildings, armoury: { level: 2, cell: to } });
    expect(stopped(t, 'armoury')).toBe(false);
  });

  it('leaves a lost building where it is with no ground to move it to', () => {
    const s = tend(raised(crafted({ '0,1': { yield: 4 }, '1,-1': { yield: 4 } }, 0), { armoury: 1 }), 0);
    const lost = { ...s, map: { ...s.map, cells: { ...s.map.cells, '1,0': { ...s.map.cells['1,0']!, side: 'shell' as const } } } };
    expect(freeCell(lost)).toBeNull();
    expect(tend(lost, 0)).toBe(lost);
  });
});

describe('the plain player’s combs (spec 04, Combs)', () => {
  /** Lilith (seed 5) in tending with ×4 deposits at 1,-1 and 0,1, a ×8 at 1,0, and `brood` bees: no honey, so nothing else is bought. */
  const deposits = (brood: number, cells: Parameters<typeof crafted>[0] = { '1,-1': { yield: 4 }, '0,1': { yield: 4 }, '1,0': { yield: 8 } }): GameState => ({ ...advanceTo(crafted(cells, brood), 0), honey: D(0) });

  it('picks the held deposit with the highest yield, then the highest level, ties by key', () => {
    expect(combFor(deposits(100))).toBe('1,0');
    // Two ×4 deposits beside the Heart are at the same level: by key.
    expect(combFor(deposits(100, { '1,-1': { yield: 4 }, '0,1': { yield: 4 } }))).toBe('0,1');
    // None held: none.
    expect(combFor(deposits(100, {}))).toBeNull();
  });

  it('raises one comb level a tending, before its purchases, when the hive’s workers are at least 4× what the level asks', () => {
    const s = deposits(200);
    const workers = bees(s).workers;
    expect(workers).toBeGreaterThanOrEqual(20);
    const t = tend(s, 0);
    expect(combOf(t, '1,0')).toBe(1);
    expect(bees(t).total).toBe(bees(s).total - 5);
    // One level a tending: the next asks 10, and a second tending raises it.
    expect(combOf(tend(t, 0), '1,0')).toBe(2);
  });

  it('raises none while its workers are fewer than 4× what the level asks', () => {
    // 19 workers: fewer than 20, 4× level 1's 5.
    const s = tend(deposits(19), 0);
    expect(bees(s).workers).toBeLessThan(20);
    expect(tend(s, 0)).toBe(s);
  });
});
