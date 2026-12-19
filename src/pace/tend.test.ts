import { describe, expect, it } from 'vitest';
import { advanceTo, buildingLevel, type GameState } from '../engine/engine';
import { acted, habited } from '../engine/cadence.test-helper';
import { D } from '../engine/num';
import { saved } from '../engine/saved.test-helper';
import { BUILD_LIST, markSites, tend } from './cycle';
import { siteFor } from './sites';

describe('the plain player’s sites (spec 04, The tended hive, The plain player)', () => {
  it('keeps an armoury, a nursery and a lodge, in turn', () => {
    expect(BUILD_LIST).toEqual(['armoury', 'nursery', 'lodge']);
  });

  it('marks its list’s next kinds at the cells their rules choose on held ground, as far as the allowance’s free points go', () => {
    const s = advanceTo(habited(), 0);
    const marked = markSites(s, 0);
    // The allowance's one point: an armoury, standing at once on held ground, and no honey spent.
    expect(Object.entries(marked.buildings)).toEqual([[siteFor(s, 'armoury'), 'armoury']]);
    expect(marked.sites).toEqual({});
    expect(marked.honey).toEqual(s.honey);
    // A point bought frees one for the next kind, a nursery, where its rule chooses with the armoury standing.
    const more = markSites({ ...marked, strength: { ...marked.strength, points: 1 } }, 0);
    expect(Object.values(more.buildings)).toEqual(['armoury', 'nursery']);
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
  it('buys an allowance point whenever the honey covers one, each dearer than the last', () => {
    // 60 minutes saved on Lilith, about 4 482 honey: it covers the first point (1 225) and the second (2 695), not the third (5 929).
    const s = saved(60);
    const t = tend(s, s.clock!);
    expect(t.strength.points).toBe(2);
    expect(t.honey.toNumber()).toBeCloseTo(s.honey.toNumber() - 1225 - 2695, 6);
  });

  it('orders every level its buildings still lack, and leaves an order it gave as it is', () => {
    const s = acted(saved(), { type: 'place', kind: 'nursery', cell: '0,1', at: saved().clock! });
    const t = tend({ ...s, honey: D(0) }, s.clock!);
    expect(t.orders.buildUp).toEqual(['0,1', '0,1']);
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
