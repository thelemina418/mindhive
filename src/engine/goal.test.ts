import { describe, expect, it } from 'vitest';
import { advanceTo, goal, initialState } from './engine';
import { acted } from './cadence.test-helper';
import { crafted, LILITH_HEART } from './ground.test-helper';
import { D } from './num';

describe('the Goal (spec 03, The Goal)', () => {
  it('names the comb’s line on a new game’s first screen, with a point to place', () => {
    expect(goal(initialState(5))).toBe('Place a comb on a deposit');
  });

  it('names Lilith’s heart while she stands, once a comb stands on a deposit', () => {
    // The ×4 deposit at 2,0 held, set by hand (a new game stalls short of it, #340); a comb placed there on the first point stands at once.
    const tended = advanceTo(crafted({ '2,0': { side: 'hive', hold: D(100) } }), 0);
    expect(goal(tended)).toBe('Place a comb on a deposit');
    expect(goal(acted(tended, { type: 'place', kind: 'comb', cell: '2,0', at: 0 }))).toBe("Take Lilith's heart");
  });

  it('drops the comb’s line once any shell has ever fallen, on every later attempt (#325)', () => {
    // The same first screen as above, but with Propylaia behind it: a swarm cleared the buildings, and the comb no longer teaches anything.
    const rich = initialState(5);
    expect(goal(rich)).toBe('Place a comb on a deposit');
    const later = { ...rich, ladder: { ...rich.ladder, defeats: [{ shell: 'propylaia' as const, vows: [], credited: 0 }] } };
    expect(goal(later)).toBe("Take Propylaia's heart");
  });

  it('reads Swarm once the hive holds her heart (spec 06, Goal lines)', () => {
    expect(goal(crafted({ [LILITH_HEART]: { side: 'hive' } }))).toBe('Swarm');
  });
});
