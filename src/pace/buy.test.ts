import { describe, expect, it } from 'vitest';
import { advanceTo, leverReadout, type GameState } from '../engine/engine';
import { crafted } from '../engine/ground.test-helper';
import { D } from '../engine/num';
import { saved } from '../engine/saved.test-helper';
import { buyLevels } from './buy';

/** Lilith's first ground in tending at clock 0, with `honey` to spend and no bees. */
const tending = (honey: number): GameState => ({ ...advanceTo(crafted({}, 0), 0), honey: D(honey) });

describe('the plain player raises buildings (spec 09, The plain player)', () => {
  it('raises the cheapest level the honey covers, again and again, until it covers none', () => {
    const { state, bought } = buyLevels(saved(170));
    expect(bought.length).toBeGreaterThan(4);
    expect(bought.length).toBe(Object.values(state.buildings).reduce((n, b) => n + b.level, 0));
    expect(leverReadout(state).filter((r) => r.affordable)).toEqual([]);
    // The cheapest each time: no building is more than a level past another.
    const levels = Object.values(state.buildings).map((b) => b.level);
    expect(Math.max(...levels) - Math.min(...levels)).toBeLessThanOrEqual(1);
  });

  it('breaks a tie by the armoury first, then the panel’s order', () => {
    // Every first level is 120: 480 buys the four.
    expect(buyLevels(tending(480)).bought).toEqual(['armoury', 'heart', 'nursery', 'lodge']);
  });

  it('pays for each through `apply`: the honey falls by the prices paid', () => {
    const { state, bought } = buyLevels(tending(300));
    expect(bought).toEqual(['armoury', 'heart']);
    expect(state.honey.toNumber()).toBe(60);
  });

  it('raises nothing when the honey covers no level', () => {
    const { state, bought } = buyLevels(tending(119));
    expect(bought).toEqual([]);
    expect(state.honey.toNumber()).toBe(119);
  });
});
