import { describe, expect, it } from 'vitest';
import { goal, initialState, LILITH_HEART } from './engine';
import { crafted } from './ground.test-helper';

describe('the Goal (spec 03, The Goal)', () => {
  it('names Lilith’s heart while she stands', () => {
    expect(goal(initialState(5))).toBe("Take Lilith's heart");
  });

  it('says she has fallen once the hive holds her heart', () => {
    expect(goal(crafted({ [LILITH_HEART]: { side: 'hive' } }))).toBe('Lilith has fallen');
  });
});
