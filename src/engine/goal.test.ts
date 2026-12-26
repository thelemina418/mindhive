import { describe, expect, it } from 'vitest';
import { advanceTo, goal, initialState } from './engine';
import { acted } from './cadence.test-helper';
import { crafted, LILITH_HEART } from './ground.test-helper';
import { D } from './num';

describe('the Goal (spec 03, The Goal)', () => {
  it('names Propylaia’s heart on a new game’s first screen, though a point is free to place (spec 06, The first Goal)', () => {
    expect(goal(initialState(5))).toBe("Take Propylaia's heart");
  });

  it('names the comb’s line once the hive holds a deposit, and Lilith’s heart again once its comb is raised (spec 04, Combs)', () => {
    // Her ×4 deposit at 1,2 held, set by hand, with bees enough to raise its comb.
    const tended = advanceTo(crafted({ '1,2': { side: 'hive', hold: D(100) } }, 200), 0);
    expect(goal(advanceTo(crafted({}), 0))).toBe("Take Lilith's heart");
    expect(goal(tended)).toBe('Raise a comb on a deposit');
    const raised = acted(tended, { type: 'raiseComb', cell: '1,2', at: 0 });
    expect(goal(raised)).toBe("Take Lilith's heart");
    // Its cell lost with another deposit held, the line comes back, though the comb keeps its level.
    const lost = { ...raised, map: { ...raised.map, cells: { ...raised.map.cells, '1,2': { ...raised.map.cells['1,2']!, side: 'shell' as const }, '1,0': { ...raised.map.cells['1,0']!, yield: 4 as const } } } };
    expect(goal(lost)).toBe('Raise a comb on a deposit');
  });

  it('drops the comb’s line once any shell has ever fallen, on every later attempt (#325)', () => {
    // The same deposit held as above, but with Propylaia behind it: a swarm cleared the buildings, and the comb no longer teaches anything.
    const rich = advanceTo(crafted({ '1,2': { side: 'hive', hold: D(100) } }), 0);
    expect(goal(rich)).toBe('Raise a comb on a deposit');
    const later = { ...rich, ladder: { ...rich.ladder, defeats: [{ shell: 'propylaia' as const, vows: {}, credited: 0 }] } };
    expect(goal(later)).toBe("Take Lilith's heart");
  });

  it('reads Take every cell once the hive holds her heart with cells of hers left, and Swarm once none is (spec 06, Between shells)', () => {
    const fell = { ...crafted({ [LILITH_HEART]: { side: 'hive' } }), mark: 'none' as const };
    expect(goal(fell)).toBe('Take every cell of Lilith');
    const all = { ...fell, map: { ...fell.map, cells: Object.fromEntries(Object.entries(fell.map.cells).map(([k, c]) => [k, { ...c, side: 'hive' as const }])) } };
    expect(goal(all)).toBe('Swarm');
    // With a shell marked the hive waits for the player alone, her cells or no (#503).
    expect(goal({ ...fell, mark: 'highest' })).toBe('Swarm');
  });
});
