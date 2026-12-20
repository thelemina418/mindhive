import { describe, expect, it } from 'vitest';
import { advanceTo, strengthReadout, type GameState } from '../engine/engine';
import { crafted } from '../engine/ground.test-helper';
import { D } from '../engine/num';
import { saved } from '../engine/saved.test-helper';
import { buyStrength } from './buy';

/** A crafted front in tending at clock 0, with `honey` to spend: part of a layout no play reaches. */
const tending = (state: GameState, honey: number): GameState => ({ ...advanceTo(state, 0), honey: D(honey) });

const levels = (s: GameState) => s.strength.levels;

describe('the plain player buys strength (spec 04 and spec 05, The plain player; #352)', () => {
  it('spends the rest of its honey on the cheapest level, again and again, until the honey covers none', () => {
    // 178 minutes saved on Lilith: five kinds' 88 honey for a first level, ×1.5 a level after (wax processing among them, #344).
    const rich = saved(178);
    const { state, bought } = buyStrength(rich);
    const all = levels(state);
    expect(bought.length).toBe(all.foragers + all.craft + all.stingers + all.brood + all.waxProcessing);
    // The honey left covers no level: every kind's next is dearer than it.
    expect(bought.length).toBeGreaterThan(10);
    expect(strengthReadout(state).kinds.filter((k) => k.affordable)).toEqual([]);
    expect(bought.every((b) => b !== 'propolis')).toBe(true);
    expect(state.strength.propolis).toBe(rich.strength.propolis);
  });

  it('breaks a tie by the panel’s order: foragers, craft, stingers, brood, then wax processing', () => {
    // Every kind's first level is 88 on Lilith, its second 132: 5 × 88 buys the five firsts in the panel's order.
    const { bought } = buyStrength(tending(crafted({}, 0), 5 * 88));
    expect(bought).toEqual(['foragers', 'craft', 'stingers', 'brood', 'waxProcessing']);
  });

  it('pays for each through `apply`: the honey falls by the prices paid', () => {
    // 88 for foragers' first, then 88 for craft's; 132 for foragers' second is more than the 50 left.
    const { state, bought } = buyStrength(tending(crafted({}, 0), 226));
    expect(bought).toEqual(['foragers', 'craft']);
    expect(state.honey.toNumber()).toBe(50);
  });

  it('buys nothing when the honey covers no level', () => {
    const { state, bought } = buyStrength(tending(crafted({}, 0), 87));
    expect(bought).toEqual([]);
    expect(state.honey.toNumber()).toBe(87);
  });
});
