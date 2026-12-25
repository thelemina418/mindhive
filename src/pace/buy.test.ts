import { describe, expect, it } from 'vitest';
import { advanceTo, buildingsHere, leverReadout, type GameState } from '../engine/engine';
import { alsoHeld, crafted } from '../engine/ground.test-helper';
import { D } from '../engine/num';
import { saved } from '../engine/saved.test-helper';
import { buyLevels } from './buy';

/** Lilith's first ground in tending at clock 0, with `honey` to spend and no bees. */
const tending = (honey: number): GameState => ({ ...advanceTo(crafted({}, 0), 0), honey: D(honey) });

describe('the plain player raises buildings (spec 09, The plain player)', () => {
  it('raises the cheapest level the honey covers, again and again, until it covers none', () => {
    // Ground held past the Heart's three free cells, so that every building has one to stand on.
    const { state, bought } = buyLevels(alsoHeld(saved(50), '2,0', '2,-1', '1,1'));
    expect(bought.length).toBeGreaterThan(5);
    expect(bought.length).toBe(Object.values(state.buildings).reduce((n, b) => n + b.level, 0));
    expect(leverReadout(state).filter((r) => r.affordable)).toEqual([]);
    // The cheapest each time: no building Lilith has is more than a level past another; the Shrine is not one.
    expect(state.buildings.shrine.level).toBe(0);
    const levels = buildingsHere(state).map((k) => state.buildings[k].level);
    expect(Math.max(...levels) - Math.min(...levels)).toBeLessThanOrEqual(1);
  });

  it('breaks a tie by the armoury first, then the shrine, then the chandlery, then the panel’s order', () => {
    // Every first level is 120: 600 would buy the five, but the first ground has room for three beside the Heart.
    expect(buyLevels(tending(600)).bought).toEqual(['armoury', 'chandlery', 'heart', 'nursery']);
    // From Gamaliel on there is a shrine.
    expect(buyLevels({ ...advanceTo(crafted({}, 0, 'gamaliel'), 0), honey: D(600) }).bought.slice(0, 3)).toEqual(['armoury', 'shrine', 'chandlery']);
    // On Propylaia, who sends no raids, there is no chandlery.
    expect(buyLevels({ ...advanceTo(crafted({}, 0, 'propylaia'), 0), honey: D(480) }).bought).toEqual(['armoury', 'heart', 'nursery', 'lodge']);
  });

  it('pays for each through `apply`: the honey falls by the prices paid', () => {
    const { state, bought } = buyLevels(tending(300));
    expect(bought).toEqual(['armoury', 'chandlery']);
    expect(state.honey.toNumber()).toBe(60);
  });

  it('raises nothing when the honey covers no level', () => {
    const { state, bought } = buyLevels(tending(119));
    expect(bought).toEqual([]);
    expect(state.honey.toNumber()).toBe(119);
  });
});
