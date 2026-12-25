import { describe, expect, it } from 'vitest';
import { advanceTo, combOf, freeCell, stopped, type GameState } from '../engine/engine';
import { acted, habited } from '../engine/cadence.test-helper';
import { alsoHeld, crafted, raised } from '../engine/ground.test-helper';
import { honeyRate } from '../engine/hive';
import { D, toNumber } from '../engine/num';
import { combFor, raiseCombs, tend } from './cycle';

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

describe('the plain player’s combs (spec 09, The plain player)', () => {
  /** Lilith (seed 5) in tending with ×4 deposits at 1,-1 and 0,1, a ×8 at 1,0, and `brood` bees: no honey, so nothing else is bought. */
  const deposits = (brood: number, cells: Parameters<typeof crafted>[0] = { '1,-1': { yield: 4 }, '0,1': { yield: 4 }, '1,0': { yield: 8 } }): GameState => ({ ...advanceTo(crafted(cells, brood), 0), honey: D(0) });

  it('picks the comb that gains the most honey now, and none where a comb would cost honey now', () => {
    // 200 bees crowd the few cells there are: five fewer are hardly missed.
    expect(combFor(deposits(200))).toBe('1,0');
    // Two ×4 deposits alike: by key.
    expect(combFor(deposits(200, { '1,-1': { yield: 4 }, '0,1': { yield: 4 } }))).toBe('0,1');
    // None held: none.
    expect(combFor(deposits(200, {}))).toBeNull();
    // A hive that can hardly fill its places loses more with five workers gone than a comb gives.
    expect(combFor(deposits(8))).toBeNull();
  });

  it('raises one after another, each gaining honey as it is raised, until none does', () => {
    const s = deposits(200);
    const t = raiseCombs(s, 0);
    expect(combOf(t, '1,0')).toBeGreaterThan(1);
    expect(toNumber(honeyRate(t))).toBeGreaterThan(toNumber(honeyRate(s)));
    expect(combFor(t)).toBeNull();
    expect(raiseCombs(t, 0)).toBe(t);
    // Tending before it buys raises none: the honey is spent first.
    expect(tend(s, 0).combs).toEqual(s.combs);
  });
});
