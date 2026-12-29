import { describe, expect, it } from 'vitest';
import { carriedReadout, initialState, type GameState } from './engine';

/** A new game with `planetTime` already credited, as a carried save would hold it. */
const withTime = (planetTime: GameState['planetTime']): GameState => ({ ...initialState(), planetTime });

const H = 3600;

describe('the carried plate’s readout (spec 07, Disclosure)', () => {
  it('lists nothing for a new game', () => {
    expect(carriedReadout(initialState())).toEqual([]);
  });

  it('lists each planet at a level, in Tree order, with its level alone', () => {
    // ☉ 50h is level 8, ☽ and ♀ 5h level 4, ♂ 4h level 3.
    expect(carriedReadout(withTime({ Sun: 50 * H, Moon: 5 * H, Mars: 4 * H, Venus: 5 * H }))).toEqual(['♂ Mars · level 3', '☉ Sun · level 8', '♀ Venus · level 4', '☽ Moon · level 4']);
  });

  it('leaves out a planet below its first level', () => {
    expect(carriedReadout(withTime({ Sun: 5 * H, Venus: 60 }))).toEqual(['☉ Sun · level 2']);
  });
});
