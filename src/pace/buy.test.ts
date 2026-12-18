import { describe, expect, it } from 'vitest';
import { advanceTo, mapCells, type GameState } from '../engine/engine';
import { crafted, LILITH, LILITH_HEART } from '../engine/ground.test-helper';
import { D } from '../engine/num';
import { saved, savedMore } from '../engine/saved.test-helper';
import { couldAfford } from './run';
import { buyStrength } from './buy';

/** A crafted front in tending at clock 0, with `honey` to spend: part of a layout no play reaches. */
const tending = (state: GameState, honey: number): GameState => ({ ...advanceTo(state, 0), honey: D(honey) });

const kinds = (s: GameState) => ({ levels: s.strength.levels, points: s.strength.points });

describe('the plain player buys strength (spec 05, Pace runner)', () => {
  it('buys the purchase that takes ground soonest: a new hive’s first ground falls sooner to sharper stingers', () => {
    // 178 minutes saved: honey for stingers (1 500), then brood (15 000), short of stingers' second
    // level after them (1 500 + 15 000 + 50 000 = 66 500).
    const rich = saved(178);
    expect(rich.honey.toNumber()).toBeGreaterThanOrEqual(16500);
    expect(rich.honey.toNumber()).toBeLessThan(66500);
    expect(couldAfford(rich)).toBe(2);
    const { state, bought } = buyStrength(rich, rich.clock!);
    expect(bought[0]).toBe('stingers');
    expect(state.strength.levels.stingers).toBeGreaterThanOrEqual(1);
  });

  it('buys at most two purchases a tending, however much honey it holds', () => {
    // Sessions of 150, 150 and 120 minutes saved: honey for three purchases, cheapest first, stingers
    // (1 500), brood (15 000) and stingers again (50 000), 66 500 in all; short of the point after
    // them (60 000 more, 126 500).
    const richer = savedMore(savedMore(saved(150), 150), 120);
    expect(richer.honey.toNumber()).toBeGreaterThanOrEqual(66500);
    expect(richer.honey.toNumber()).toBeLessThan(126500);
    expect(couldAfford(richer)).toBe(3);
    const { state, bought } = buyStrength(richer, richer.clock!);
    expect(bought.length).toBeLessThanOrEqual(2);
    const { levels, points } = kinds(state);
    expect(levels.brood + levels.stingers + points).toBe(bought.length);
  });

  it('pays for each through `apply`: the honey falls by the prices paid', () => {
    // 90 minutes saved: honey under the 16 500 stingers' first level (1 500) and brood (15 000) need together.
    const saving = saved(90);
    expect(saving.honey.toNumber()).toBeLessThan(16500);
    const { state, bought } = buyStrength(saving, saving.clock!);
    expect(bought).toEqual(['stingers']);
    expect(saving.honey.sub(state.honey).toNumber()).toBe(1500);
  });

  it('buys nothing when no purchase takes ground sooner than buying nothing', () => {
    // Lilith's heart, struck down to a hold of 1, falls in the first second whatever is bought.
    const cells = Object.fromEntries(mapCells(LILITH).map(({ key }) => [key, key === LILITH_HEART ? { hold: D(1) } : { side: 'hive' as const, yield: 1 as const }]));
    const { state, bought, fallbacks } = buyStrength(tending(crafted(cells, 400), 20000), 0);
    expect(bought).toEqual([]);
    expect(fallbacks).toBe(0);
    expect(state.honey.toNumber()).toBe(20000);
  });

  it('falls back to the cheapest affordable purchase when no copy takes ground within the horizon, and counts it', () => {
    // No bees: nothing is struck within six credited minutes, whatever is bought.
    const { bought, fallbacks } = buyStrength(tending(crafted({}, 0), 45000), 0, 0.1);
    // Stingers' first level is the cheapest (1 500); then brood (15 000).
    expect(bought).toEqual(['stingers', 'brood']);
    expect(fallbacks).toBe(2);
  });
});
