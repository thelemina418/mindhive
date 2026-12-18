import { describe, expect, it } from 'vitest';
import { advanceTo, goal, initialState } from './engine';
import { acted } from './cadence.test-helper';
import { crafted, LILITH_HEART } from './ground.test-helper';
import { D } from './num';

describe('the Goal (spec 03, The Goal)', () => {
  it('names Propylaia’s heart on a new game’s first screen, though a point is free to place (spec 06, The first Goal)', () => {
    expect(goal(initialState(5))).toBe("Take Propylaia's heart");
  });

  it('names the comb’s line once the hive holds a deposit, and Lilith’s heart again once a comb stands on it', () => {
    // Her ×4 deposit at 1,2 held, set by hand; a comb placed there on the first point stands at once.
    const tended = advanceTo(crafted({ '1,2': { side: 'hive', hold: D(100) } }), 0);
    expect(goal(advanceTo(crafted({}), 0))).toBe("Take Lilith's heart");
    expect(goal(tended)).toBe('Place a comb on a deposit');
    expect(goal(acted(tended, { type: 'place', kind: 'comb', cell: '1,2', at: 0 }))).toBe("Take Lilith's heart");
  });

  it('drops the comb’s line once any shell has ever fallen, on every later attempt (#325)', () => {
    // The same deposit held as above, but with Propylaia behind it: a swarm cleared the buildings, and the comb no longer teaches anything.
    const rich = advanceTo(crafted({ '1,2': { side: 'hive', hold: D(100) } }), 0);
    expect(goal(rich)).toBe('Place a comb on a deposit');
    const later = { ...rich, ladder: { ...rich.ladder, defeats: [{ shell: 'propylaia' as const, vows: [], credited: 0 }] } };
    expect(goal(later)).toBe("Take Lilith's heart");
  });

  it('reads Swarm once the hive holds her heart (spec 06, Goal lines)', () => {
    expect(goal(crafted({ [LILITH_HEART]: { side: 'hive' } }))).toBe('Swarm');
  });
});
