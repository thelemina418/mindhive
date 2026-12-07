import { describe, expect, it } from 'vitest';
import { advanceTo, goal, initialState } from './engine';
import { acted, focusing } from './cadence.test-helper';
import { crafted, LILITH_HEART } from './ground.test-helper';

const AT = 50 * 60_000;

describe('the Goal (spec 03, The Goal)', () => {
  it('names Lilith’s heart while she stands, once a comb stands on a deposit', () => {
    expect(goal(initialState(5))).toBe('Deploy a comb on a deposit');
    // The first session's comb stands on plain ground at -1,2; moved onto the ×4 deposit taken at 2,0, it does.
    const tended = acted(advanceTo(focusing(50), AT), { type: 'endFocus', at: AT }, { type: 'dismiss', at: AT });
    expect(goal(tended)).toBe('Deploy a comb on a deposit');
    expect(goal(acted(tended, { type: 'moveBuilding', from: '-1,2', to: '2,0', at: AT }))).toBe("Take Lilith's heart");
  });

  it('reads Swarm once the hive holds her heart (spec 06, Goal lines)', () => {
    expect(goal(crafted({ [LILITH_HEART]: { side: 'hive' } }))).toBe('Swarm');
  });
});
