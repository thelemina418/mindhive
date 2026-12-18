import { describe, expect, it } from 'vitest';
import { advanceTo, type GameState } from '../engine/engine';
import { crafted, lastCell } from '../engine/ground.test-helper';
import { D } from '../engine/num';
import { saved } from '../engine/saved.test-helper';
import { acted } from '../engine/cadence.test-helper';
import { couldAfford } from './run';
import { buyStrength } from './buy';

/** A crafted front in tending at clock 0, with `honey` to spend: part of a layout no play reaches. */
const tending = (state: GameState, honey: number): GameState => ({ ...advanceTo(state, 0), honey: D(honey) });

const kinds = (s: GameState) => ({ levels: s.strength.levels, points: s.strength.points });

describe('the plain player buys strength (spec 05, Pace runner)', () => {
  it('buys the purchase that takes ground soonest: an army’s next cell falls sooner to sharper stingers', () => {
    // 400 bees on Propylaia, soldiers past what the front can use: every edge of her front full and harrying at its most, so 5% more strike takes the
    // next cell sooner; no other kind's level moves the strike. (On Lilith a new hive's cold front holds against any army, #341.)
    const army = acted(tending(crafted({}, 400, 'propylaia'), 500), { type: 'setOnlyUsable', onlyUsable: false, at: 0 });
    const { state, bought } = buyStrength(army, 0);
    expect(bought[0]).toBe('stingers');
    expect(state.strength.levels.stingers).toBeGreaterThanOrEqual(1);
  });

  it('buys at most two purchases a tending, however much honey it holds', () => {
    // 178 minutes saved on Lilith: many purchases, cheapest first, from five kinds' 88 honey (wax processing among them, #344) and the allowance point's 1 225.
    // The allowance points are its tending's to buy, never its buying's.
    const rich = saved(178);
    expect(couldAfford(rich)).toBe(55);
    const { state, bought } = buyStrength(rich, rich.clock!);
    expect(bought.length).toBe(2);
    const { levels, points } = kinds(state);
    expect(levels.foragers + levels.craft + levels.stingers + levels.brood + levels.waxProcessing).toBe(bought.length);
    expect(points).toBe(0);
  });

  it('pays for each through `apply`: the honey falls by the prices paid', () => {
    // Her holds as played (#344), a new hive's front advances on Lilith: sharper stingers take her next cell soonest, twice, at 88 and then 132.
    const saving = saved(90);
    const { state, bought } = buyStrength(saving, saving.clock!);
    expect(bought).toEqual(['stingers', 'stingers']);
    expect(saving.honey.sub(state.honey).toNumber()).toBe(220);
  });

  it('buys nothing when no purchase takes ground sooner than buying nothing', () => {
    // Lilith's last cell, her heart struck down to a hold of 0.01, falls in the first second whatever is bought.
    const { state, bought, fallbacks } = buyStrength(tending(lastCell('lilith'), 20000), 0);
    expect(bought).toEqual([]);
    expect(fallbacks).toBe(0);
    expect(state.honey.toNumber()).toBe(20000);
  });

  it('falls back to the cheapest affordable purchase when no copy takes ground within the horizon, and counts it', () => {
    // No bees: nothing is struck within six credited minutes, whatever is bought.
    const { bought, fallbacks } = buyStrength(tending(crafted({}, 0), 45000), 0, 0.1);
    // Every kind's first level is 88 on Lilith: the tie goes to the panel's order, foragers, then craft, whose 88 is under foragers' second level's 132.
    expect(bought).toEqual(['foragers', 'craft']);
    expect(fallbacks).toBe(2);
  });
});
