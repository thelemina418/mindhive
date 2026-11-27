/** Rectification (spec 07, #46): a fallen averse shell's sign or planet counts for more until the swarm. */
import { describe, expect, it } from 'vitest';
import { apply, hiveRates, planetRectification, planetRectified, rectifiedLevels, rulerMultiplier, signCost, signRectified, type GameState, type Sign } from './engine';
import { TUNING } from './catalogue';
import { D } from './num';
import { citrinitasState } from './abyss.test-helper';
import type { ShellPlanet } from './shells';

/** `s` with the shells of `signs` and `planets` conquered, by editing only the hive's cells. */
const fallen = (s: GameState, signs: Sign[], planets: ShellPlanet[] = []): GameState => {
  const keys = [...signs.map((x) => s.hive.signShells[x]!), ...planets.map((p) => s.hive.shells[p]!)];
  return { ...s, hive: { ...s.hive, cells: { ...s.hive.cells, ...Object.fromEntries(keys.map((k) => [k, { kind: 'open' } as const])) } } };
};
/** A Citrinitas game with one Sol beside the Heart and Leo at level 10. */
const sol = (): GameState => ({ ...apply(citrinitasState(), { type: 'place', variety: 'Sol', cell: { q: 1, r: 0 }, at: 0 }), zodiac: { Leo: 10, Cancer: 4 } });
const honey = (s: GameState): number => hiveRates(s).honey.toNumber();

describe('a rectified sign', () => {
  it('is one whose zodiacal shell has fallen in this hive', () => {
    const s = sol();
    expect(signRectified(s.hive, 'Leo')).toBe(false);
    expect(signRectified(fallen(s, ['Leo']).hive, 'Leo')).toBe(true);
    expect(signRectified(fallen(s, ['Leo']).hive, 'Cancer')).toBe(false);
  });

  it('counts its levels × the tuned multiple, and leaves the other signs and an unrectified hive’s levels as bought', () => {
    const s = sol();
    expect(rectifiedLevels(s.hive, s.zodiac)).toBe(s.zodiac);
    const hive = fallen(s, ['Leo']).hive;
    expect(rectifiedLevels(hive, s.zodiac)).toEqual({ Leo: 10 * TUNING.rectified.sign, Cancer: 4 });
    expect(rectifiedLevels(hive, s.zodiac)).toBe(rectifiedLevels(hive, s.zodiac));
  });

  it('strengthens both of its effects: its ruler’s multiplier and its element’s honey', () => {
    const s = sol();
    const { rulerBonus, triplicityBonus } = TUNING.zodiac;
    const m = TUNING.rectified.sign;
    const expected = ((1 + rulerBonus * 10 * m) * (1 + triplicityBonus * 10 * m)) / ((1 + rulerBonus * 10) * (1 + triplicityBonus * 10));
    expect(honey(s)).toBeGreaterThan(0);
    expect(honey(fallen(s, ['Leo'])) / honey(s)).toBeCloseTo(expected, 9);
    // A sign that rules no glyph on the route, and whose element no qi has, changes nothing.
    expect(honey(fallen(s, ['Cancer']))).toBeCloseTo(honey(s), 9);
  });

  it('costs what its bought level costs, and keeps that level', () => {
    const s = sol();
    const after = fallen(s, ['Leo']);
    expect(signCost(after, 'Leo')!.eq(signCost(s, 'Leo')!)).toBe(true);
    expect(after.zodiac).toBe(s.zodiac);
  });
});

describe('a rectified planet', () => {
  it('is one whose planetary shell has fallen in this hive; ♄ never is', () => {
    const s = sol();
    expect(planetRectified(s.hive, 'Sun')).toBe(false);
    const hive = fallen(s, [], ['Sun']).hive;
    expect(planetRectified(hive, 'Sun')).toBe(true);
    expect(planetRectified(hive, 'Saturn')).toBe(false);
    expect(planetRectification(hive, 'Sun')).toBe(TUNING.rectified.planet);
    expect(planetRectification(hive, 'Moon')).toBe(1);
  });

  it('multiplies what a route through its glyphs makes, once, and nothing on a route without them', () => {
    const s = sol();
    expect(honey(fallen(s, [], ['Sun'])) / honey(s)).toBeCloseTo(TUNING.rectified.planet, 9);
    expect(honey(fallen(s, [], ['Moon']))).toBeCloseTo(honey(s), 9);
    // Beside the sign's own multiplier, not in place of it.
    expect(rulerMultiplier(s.zodiac, 'Sun')).toBe(1 + TUNING.zodiac.rulerBonus * 10);
  });
});

describe('rectification and the swarm', () => {
  it('is gone in the hive a swarm founds, and nothing of it is kept in the state', () => {
    const s = { ...fallen(sol(), ['Leo'], ['Sun']), honey: D(0) };
    const conquered = { ...s, hive: { ...s.hive, conquered: [s.hive.signShells.Leo!, s.hive.shells.Sun!] } };
    const next = apply(conquered, { type: 'swarm', at: 0 });
    expect(next.swarms).toBe(s.swarms + 1);
    expect(signRectified(next.hive, 'Leo')).toBe(false);
    expect(planetRectified(next.hive, 'Sun')).toBe(false);
    expect(Object.keys(next)).toEqual(Object.keys(s));
  });

  it('does nothing in a hive that laid no shells', () => {
    const s = sol();
    const bare = { ...s, hive: { ...s.hive, shells: {}, signShells: {} } };
    expect(rectifiedLevels(bare.hive, s.zodiac)).toBe(s.zodiac);
    expect(planetRectification(bare.hive, 'Sun')).toBe(1);
  });
});
