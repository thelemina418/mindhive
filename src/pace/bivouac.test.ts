import { describe, expect, it } from 'vitest';
import { acted } from '../engine/cadence.test-helper';
import { advanceTo, fallen, type GameState } from '../engine/engine';
import { lastCell } from '../engine/ground.test-helper';
import { D, toNumber } from '../engine/num';
import { climb, retake } from './bivouac';

const MIN = 60_000;

/**
 * Lilith fallen in a 15-minute session, back in tending, with `jelly` royal
 * jelly: more than her one bounty pays, spread over the state so the buying
 * has several powers to choose between.
 */
function fallenWith(jelly: number): GameState {
  const s = acted(advanceTo(lastCell(), 0), { type: 'beginFocus', habit: null, minutes: null, at: 0 });
  const back = acted(advanceTo(s, 15 * MIN), { type: 'endFocus', at: 15 * MIN }, { type: 'dismiss', at: 15 * MIN });
  return { ...back, jelly: D(jelly) };
}

describe('the plain player between attempts (spec 06, Pace runner)', () => {
  it('swarms from the fallen shell, chooses the next one up, takes no vows and leaves, in tending on it', () => {
    const fell = fallenWith(0);
    expect(fallen(fell)).toBe(true);
    const { state } = climb(fell, 15 * MIN);
    expect(state.bivouac).toBeNull();
    expect(state.ladder.shell).toBe('gamaliel');
    expect(state.vows).toEqual([]);
    expect(fallen(state)).toBe(false);
    expect(state.session.mode).toBe('tending');
    expect(state.ladder.defeats.map((d) => d.shell)).toEqual(['lilith']);
  });

  it('buys the cheapest Queen power it can afford, again and again until none is affordable, a tie going to the first in the panel’s order', () => {
    // 75 jelly: Fecund 5, Viaticum 8, Fecund 10, Quickening 12, Viaticum 16, then Fecund and Temenos both at 20 (Fecund first in the panel), leaving 4.
    const { state, bought } = climb(fallenWith(75), 15 * MIN);
    expect(bought).toEqual(['fecund', 'viaticum', 'fecund', 'quickening', 'viaticum', 'fecund']);
    expect(state.queen).toEqual({ fecund: 3, viaticum: 2, quickening: 1, temenos: 0 });
    expect(toNumber(state.jelly)).toBe(4);
  });

  it('buys nothing when no power is affordable', () => {
    const { state, bought } = climb(fallenWith(4), 15 * MIN);
    expect(bought).toEqual([]);
    expect(toNumber(state.jelly)).toBe(4);
  });

  it('retakes the shell just beaten instead, for the farming check, buying as it would', () => {
    const { state, bought } = retake(fallenWith(75), 15 * MIN);
    expect(state.ladder.shell).toBe('lilith');
    expect(fallen(state)).toBe(false);
    expect(state.bivouac).toBeNull();
    expect(bought).toEqual(climb(fallenWith(75), 15 * MIN).bought);
  });
});
