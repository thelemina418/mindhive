import { describe, expect, it } from 'vitest';
import { advanceTo, goal, initialState } from './engine';
import { acted, focusing } from './cadence.test-helper';
import { crafted, LILITH_HEART } from './ground.test-helper';
import { D } from './num';

const AT = 60 * 60_000;

describe('the Goal (spec 03, The Goal)', () => {
  it('names Propylaia’s heart on a new game’s first screen, before any building can be afforded (#305)', () => {
    expect(goal(initialState(5))).toBe("Take Propylaia's heart");
    // Her court's ×4 deposit, held, and the honey for a comb (86 on her): the buildings panel shows, and the comb's line with it.
    const rich = { ...initialState(5), honey: D(86) };
    expect(goal(rich)).toBe('Place a comb on a deposit');
    expect(goal({ ...rich, honey: D(85) })).toBe("Take Propylaia's heart");
  });

  it('names Lilith’s heart while she stands, once a comb stands on a deposit', () => {
    expect(goal(initialState(5, 'lilith'))).toBe("Take Lilith's heart");
    // An hour-long first session takes the ×4 deposit at 4,-2 (not yet at 50 minutes since #308); a comb placed there, its honey saved, stands at once.
    const tended = acted(advanceTo(focusing(60), AT), { type: 'endFocus', at: AT }, { type: 'dismiss', at: AT });
    expect(goal(tended)).toBe('Place a comb on a deposit');
    expect(goal(acted(tended, { type: 'place', kind: 'comb', cell: '4,-2', at: AT }))).toBe("Take Lilith's heart");
  });

  it('drops the comb’s line once any shell has ever fallen, on every later attempt (#325)', () => {
    // The same rich first screen as above, but with Propylaia behind it: a swarm cleared the buildings, and the comb no longer teaches anything.
    const rich = { ...initialState(5), honey: D(86) };
    expect(goal(rich)).toBe('Place a comb on a deposit');
    const later = { ...rich, ladder: { ...rich.ladder, defeats: [{ shell: 'propylaia' as const, vows: [], credited: 0 }] } };
    expect(goal(later)).toBe("Take Propylaia's heart");
  });

  it('reads Swarm once the hive holds her heart (spec 06, Goal lines)', () => {
    expect(goal(crafted({ [LILITH_HEART]: { side: 'hive' } }))).toBe('Swarm');
  });
});
