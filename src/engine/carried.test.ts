import { describe, expect, it } from 'vitest';
import { carriedReadout, initialState, type GameState } from './engine';

/** A new game with `planetTime` already credited, as a carried save would hold it. */
const withTime = (planetTime: GameState['planetTime']): GameState => ({ ...initialState(), planetTime });

const H = 3600;

describe('the carried plate’s readout (spec 07, Disclosure)', () => {
  it('lists nothing for a new game', () => {
    expect(carriedReadout(initialState())).toEqual([]);
  });

  it('lists each planet that holds an option, in Tree order, with its level and the options it grants', () => {
    // ☉ 50h is level 8 (three points), ☽ 5h level 4 (one), ♂ 4h level 3 (the spur), ♀ 1h level 1 (none yet: left out).
    expect(carriedReadout(withTime({ Sun: 50 * H, Moon: 5 * H, Mars: 4 * H, Venus: H }))).toEqual(['♂ Mars · level 3 · spur', '☉ Sun · level 8 · allowance +3', '☽ Moon · level 4 · allowance +1']);
  });

  it('leaves out a planet below its first option', () => {
    expect(carriedReadout(withTime({ Sun: 5 * H }))).toEqual([]);
  });
});
