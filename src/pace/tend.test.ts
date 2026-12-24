import { describe, expect, it } from 'vitest';
import { advanceTo, bees, buildingLevel, combOf, initialState, type GameState } from '../engine/engine';
import { acted, habited } from '../engine/cadence.test-helper';
import { crafted } from '../engine/ground.test-helper';
import { D } from '../engine/num';
import { saved } from '../engine/saved.test-helper';
import { buildList, combFor, markSites, tend } from './cycle';
import { siteFor } from './sites';

describe('the plain player’s sites (spec 04, The tended hive, The plain player)', () => {
  it('keeps a nursery and a lodge in turn, with a chandlery last where she sends husks, and no armoury, which gives nothing', () => {
    expect(buildList(initialState(5, 'propylaia'))).toEqual(['nursery', 'lodge']);
    expect(buildList(initialState(5, 'lilith'))).toEqual(['nursery', 'lodge', 'chandlery']);
  });

  it('marks its list’s next kinds at the best cells on held ground, as far as the propolis’s free points go', () => {
    const s = advanceTo(habited(), 0);
    const marked = markSites(s, 0);
    // The propolis's one point: a nursery, standing at once on held ground, and no honey spent.
    expect(Object.entries(marked.buildings)).toEqual([[siteFor(s), 'nursery']]);
    expect(marked.sites).toEqual({});
    expect(marked.honey).toEqual(s.honey);
    // A point bought frees one for the next kind, a lodge, at the best cell left.
    const more = markSites({ ...marked, strength: { ...marked.strength, propolis: 1 } }, 0);
    expect(Object.values(more.buildings)).toEqual(['nursery', 'lodge']);
    expect(markSites(more, 0)).toBe(more);
  });

  it('puts every level of what it places into the build-up order', () => {
    const marked = markSites(advanceTo(habited(), 0), 0);
    const armoury = Object.keys(marked.buildings)[0]!;
    // An armoury stands at level 1 of 3: two entries.
    expect(marked.orders.buildUp).toEqual([armoury, armoury]);
  });
});

describe('the plain player’s tending (spec 04, The tended hive, The plain player)', () => {
  it('buys an measure of propolis whenever the honey covers one, each dearer than the last', () => {
    // 60 minutes saved on Lilith, about 4 482 honey: it covers the first point (1 225) and the second (2 695), not the third (5 929).
    const s = saved(60);
    const t = tend(s, s.clock!);
    expect(t.strength.propolis).toBe(2);
    expect(t.honey.toNumber()).toBeCloseTo(s.honey.toNumber() - 1225 - 2695, 6);
  });

  it('orders every level its buildings still lack whose need is met, and leaves an order it gave as it is', () => {
    const s = acted(saved(), { type: 'place', kind: 'nursery', cell: '0,1', at: saved().clock! });
    const t = tend({ ...s, honey: D(0) }, s.clock!);
    // Levels 2 and 3, and 4 since its cell is at level 3; not 5, with no other kind beside it (spec 04, Late buildings).
    expect(t.orders.buildUp).toEqual(['0,1', '0,1', '0,1']);
    expect(buildingLevel(t.buildingLevels, '0,1')).toBe(1);
    expect(tend(t, s.clock!)).toBe(t);
  });

  it('keeps the orders an attempt starts with, but for the build-up order', () => {
    const s: GameState = { ...advanceTo(habited(), 0), honey: D(0) };
    expect(tend(s, 0)).toBe(s);
    const set = acted(s, { type: 'setCastes', soldiers: 60, at: 0 });
    expect(tend(set, 0)).toBe(set);
  });
});

describe('the plain player’s combs (spec 04, Combs and propolis)', () => {
  /** Lilith (seed 5) in tending with ×4 deposits at 1,-1 and 0,1, a ×8 at 1,0, and `brood` bees: no honey, so nothing else is bought. */
  const deposits = (brood: number, cells: Parameters<typeof crafted>[0] = { '1,-1': { yield: 4 }, '0,1': { yield: 4 }, '1,0': { yield: 8 } }): GameState => ({ ...advanceTo(crafted(cells, brood), 0), honey: D(0) });

  it('picks the held deposit with the highest yield, then the warmest, ties by key', () => {
    expect(combFor(deposits(100))).toBe('1,0');
    // Two ×4 deposits beside the Heart are as warm: by key.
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
    // 20 bees, some of them soldiers: fewer than 20 workers, 4× level 1's 5.
    const s = deposits(20);
    expect(bees(s).workers).toBeLessThan(20);
    expect(tend(s, 0)).toBe(s);
  });
});
