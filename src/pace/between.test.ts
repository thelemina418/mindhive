import { describe, expect, it } from 'vitest';
import { acted } from '../engine/cadence.test-helper';
import { advanceTo, fallen, type GameState } from '../engine/engine';
import { lastCell } from '../engine/ground.test-helper';
import { D, toNumber } from '../engine/num';
import { buyPowers, retake } from './between';

const MIN = 60_000;

/**
 * Lilith fallen in a 15-minute session, the hive swarmed by itself to
 * Gamaliel, back in tending, with `jelly` royal jelly: more than her one
 * bounty pays, spread over the state so the buying has several powers to
 * choose between.
 */
function tendedWith(jelly: number): GameState {
  const s = acted(advanceTo(lastCell(), 0), { type: 'beginFocus', habit: null, minutes: null, at: 0 });
  const back = acted(advanceTo(s, 15 * MIN), { type: 'endFocus', at: 15 * MIN }, { type: 'dismiss', at: 15 * MIN });
  return { ...back, jelly: D(jelly) };
}

describe('the plain player between shells (spec 06, Between shells: The plain player)', () => {
  it('buys the cheapest Queen power it can afford, again and again until none is, a tie going to the first in the panel’s order', () => {
    // 75 jelly: Fecund, Viaticum and Quickening 5 each, Fecund 10, Viaticum 16, then Fecund 20, leaving 14.
    const { state, bought } = buyPowers(tendedWith(75), 15 * MIN);
    expect(bought).toEqual(['fecund', 'viaticum', 'quickening', 'fecund', 'viaticum', 'fecund']);
    expect(state.queen).toEqual({ fecund: 3, viaticum: 2, quickening: 1 });
    expect(toNumber(state.jelly)).toBe(14);
  });

  it('buys nothing when no power is affordable, and never sets the scout or takes a vow', () => {
    const { state, bought } = buyPowers(tendedWith(4), 15 * MIN);
    expect(bought).toEqual([]);
    expect(toNumber(state.jelly)).toBe(4);
    expect(state.scout).toBe('highest');
    expect(state.nextVows).toEqual({});
  });

  it('retakes the shell just beaten for the farming check: scouted by hand and swarmed to', () => {
    const state = retake(tendedWith(0), 15 * MIN, 'lilith');
    expect(state.ladder.shell).toBe('lilith');
    expect(fallen(state)).toBe(false);
  });
});
