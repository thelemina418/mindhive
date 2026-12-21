import { describe, expect, it } from 'vitest';
import { type GameState } from '../engine/engine';
import { acted, habited } from '../engine/cadence.test-helper';
import { defeatsBelow } from '../engine/climb.test-helper';
import { dreamsWanted, pickDreams } from './dreams';

const H = 3600;

/** `habited()` (h1 on ☽, h2 on ♂) with Lilith and Gamaliel fallen and `planetTime` credited. */
const dreamer = (planetTime: GameState['planetTime']): GameState => {
  const s = habited();
  return { ...s, planetTime, ladder: { ...s.ladder, defeats: defeatsBelow(2) } };
};

describe('the plain player\'s pick for Somnium (spec 06, The spheres\' virtues, The plain player)', () => {
  it('picks nothing before Gamaliel falls', () => {
    const s = habited();
    expect(dreamsWanted(s, 'h2')).toEqual([]);
    expect(pickDreams(s, 'h2', 0)).toBe(s);
  });

  it('picks the planet of the habit it runs next, then the highest levels, ties in the planets\' order, as many as the rank', () => {
    // ☽ at level 3 (3h): rank 2. ☉ at level 4 (9h), ♃ at level 4 (5h).
    const s = dreamer({ Moon: 3 * H, Sun: 9 * H, Jupiter: 5 * H });
    expect(dreamsWanted(s, 'h2')).toEqual(['Mars', 'Jupiter']);
    expect(dreamsWanted(s, 'h1')).toEqual(['Moon', 'Jupiter']);
    // A session on no habit: the highest levels alone, ♃ before ☉ in the planets' order.
    expect(dreamsWanted(s, null)).toEqual(['Jupiter', 'Sun']);
  });

  it('changes its pick each tending to suit the next session, setting aside what it no longer wants first', () => {
    const s = dreamer({ Moon: 3 * H, Sun: 9 * H, Jupiter: 5 * H });
    const mars = pickDreams(s, 'h2', 0);
    expect(mars.somnium).toEqual(['Mars', 'Jupiter']);
    expect(pickDreams(mars, 'h1', 0).somnium).toEqual(['Jupiter', 'Moon']);
    expect(pickDreams(mars, 'h2', 0)).toBe(mars);
    expect(acted(mars, { type: 'pickBlessing', planet: 'Mars', picked: false, at: 0 }).somnium).toEqual(['Jupiter']);
  });
});
