import { describe, expect, it } from 'vitest';
import { acted } from '../engine/cadence.test-helper';
import { advanceTo, fallen, NO_QUEEN, type GameState } from '../engine/engine';
import { lastCell } from '../engine/ground.test-helper';
import { D, toNumber } from '../engine/num';
import { buyPowers, retake } from './between';

const MIN = 60_000;

/**
 * Lilith fallen in a 15-minute session, the hive swarmed to
 * Gamaliel in the tending after, with `jelly` royal jelly: more than its one
 * bounty pays, spread over the state so the buying has several powers to
 * choose between.
 */
function tendedWith(jelly: number): GameState {
  const s = acted(advanceTo(lastCell(), 0), { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: 0 });
  const back = acted(advanceTo(s, 15 * MIN), { type: 'endFocus', at: 15 * MIN }, { type: 'dismiss', at: 15 * MIN }, { type: 'swarm', at: 15 * MIN });
  return { ...back, jelly: D(jelly) };
}

describe('the plain player between shells (spec 06, Between shells: The plain player)', () => {
  it('buys the cheapest Queen power it can afford, again and again until none is, a tie going to the first in the plain player’s order', () => {
    // 50 jelly on Gamaliel, whose melissae are met: the six powers on offer at 5 each, ☿'s not among them, then ♀'s and ☉'s second level at 8, leaving 4.
    const { state, bought } = buyPowers(tendedWith(50), 15 * MIN);
    expect(bought).toEqual(['Venus', 'Sun', 'Moon', 'Mars', 'Jupiter', 'Saturn', 'Venus', 'Sun']);
    expect(state.queen).toEqual({ ...NO_QUEEN, Venus: 2, Sun: 2, Moon: 1, Mars: 1, Jupiter: 1, Saturn: 1 });
    expect(toNumber(state.jelly)).toBe(4);
  });

  it('buys nothing when no power is affordable, and never sets the mark or takes a vow', () => {
    const { state, bought } = buyPowers(tendedWith(4), 15 * MIN);
    expect(bought).toEqual([]);
    expect(toNumber(state.jelly)).toBe(4);
    expect(state.mark).toBe('highest');
    expect(state.nextVows).toEqual({});
  });

  it('retakes the shell just beaten for the farming check: marked by hand and swarmed to', () => {
    const state = retake(tendedWith(0), 15 * MIN, 'lilith');
    expect(state.ladder.shell).toBe('lilith');
    expect(fallen(state)).toBe(false);
  });
});
