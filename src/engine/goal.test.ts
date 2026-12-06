import { describe, expect, it } from 'vitest';
import { goal, initialState, LILITH_HEART } from './engine';
import { crafted } from './ground.test-helper';

describe('the Goal (spec 03, The Goal)', () => {
  it('names Lilith’s heart while she stands, once a comb stands on a deposit', () => {
    expect(goal(initialState(5))).toBe('Deploy a comb on a deposit');
    expect(goal({ ...crafted({ '1,0': { yield: 4 } }), buildings: { '1,0': 'comb' } })).toBe("Take Lilith's heart");
  });

  it('says she has fallen once the hive holds her heart', () => {
    expect(goal(crafted({ [LILITH_HEART]: { side: 'hive' } }))).toBe('Lilith has fallen');
  });
});
