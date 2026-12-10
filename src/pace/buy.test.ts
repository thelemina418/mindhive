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
    // 178 minutes saved: 40 934 honey, enough for stingers (10 000) and then brood, stingers or wax (30 000).
    const rich = saved(178);
    expect(couldAfford(rich)).toBe(2);
    const { state, bought } = buyStrength(rich, rich.clock!);
    expect(bought[0]).toBe('stingers');
    expect(state.strength.levels.stingers).toBeGreaterThanOrEqual(1);
  });

  it('buys at most two purchases a tending, however much honey it holds', () => {
    // Sessions of 150, 150 and 120 minutes saved: 169 601 honey, enough for five purchases.
    const richer = savedMore(savedMore(saved(150), 150), 120);
    expect(couldAfford(richer)).toBe(5);
    const { state, bought } = buyStrength(richer, richer.clock!);
    expect(bought.length).toBeLessThanOrEqual(2);
    const { levels, points } = kinds(state);
    expect(levels.brood + levels.stingers + levels.wax + points).toBe(bought.length);
  });

  it('pays for each through `apply`: the honey falls by the prices paid', () => {
    // 90 minutes saved: 12 746 honey. Stingers' first level is 10 000; nothing else is affordable after it.
    const saving = saved(90);
    const { state, bought } = buyStrength(saving, saving.clock!);
    expect(bought).toEqual(['stingers']);
    expect(saving.honey.sub(state.honey).toNumber()).toBe(10000);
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
    // Stingers' first level is the cheapest (10 000); then brood, stingers and wax all cost 30 000, and a tie goes to brood, stingers, wax, point.
    expect(bought).toEqual(['stingers', 'brood']);
    expect(fallbacks).toBe(2);
  });
});
