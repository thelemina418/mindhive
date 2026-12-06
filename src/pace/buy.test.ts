import { describe, expect, it } from 'vitest';
import { advanceTo, initialState, LILITH_HEART, mapCells, type GameState } from '../engine/engine';
import { crafted } from '../engine/ground.test-helper';
import { D } from '../engine/num';
import { buyStrength } from './buy';

/** `state` in tending at clock 0, with `honey` to spend: a crafted purse no play reaches this early. */
const tending = (state: GameState, honey: number): GameState => ({ ...advanceTo(state, 0), honey: D(honey) });

const kinds = (s: GameState) => ({ levels: s.strength.levels, points: s.strength.points });

describe('the plain player buys strength (spec 05, Pace runner)', () => {
  it('buys the purchase that takes ground soonest: a new hive’s first ground falls sooner to sharper stingers', () => {
    const { state, bought } = buyStrength(tending(initialState(5), 2000), 0);
    expect(bought[0]).toBe('stingers');
    expect(state.strength.levels.stingers).toBeGreaterThanOrEqual(1);
  });

  it('buys at most two purchases a tending, however much honey it holds', () => {
    const { state, bought } = buyStrength(tending(initialState(5), 1e9), 0);
    expect(bought.length).toBeLessThanOrEqual(2);
    const { levels, points } = kinds(state);
    expect(levels.brood + levels.stingers + levels.wax + points).toBe(bought.length);
  });

  it('pays for each through `apply`: the honey falls by the prices paid', () => {
    const { state } = buyStrength(tending(initialState(5), 2000), 0);
    // Stingers' first level is 500 honey and its second 1 250; brood 600, wax 500.
    expect(2000 - state.honey.toNumber()).toBeGreaterThanOrEqual(500);
  });

  it('buys nothing when no purchase takes ground sooner than buying nothing', () => {
    // Lilith's heart, struck down to a hold of 1, falls in the first second whatever is bought.
    const cells = Object.fromEntries(mapCells().map(({ key }) => [key, key === LILITH_HEART ? { hold: D(1) } : { side: 'hive' as const, yield: 1 as const }]));
    const { state, bought, fallbacks } = buyStrength(tending(crafted(cells, 400), 2000), 0);
    expect(bought).toEqual([]);
    expect(fallbacks).toBe(0);
    expect(state.honey.toNumber()).toBe(2000);
  });

  it('falls back to the cheapest affordable purchase when no copy takes ground within the horizon, and counts it', () => {
    // No bees: nothing is struck within six credited minutes, whatever is bought.
    const { bought, fallbacks } = buyStrength(tending(crafted({}, 0), 1100), 0, 0.1);
    // Stingers and wax cost 500 each; a tie goes to brood, stingers, wax, point. Brood is 600, so 100 honey is left over.
    expect(bought).toEqual(['stingers', 'wax']);
    expect(fallbacks).toBe(2);
  });
});
