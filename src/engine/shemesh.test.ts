import { describe, expect, it } from 'vitest';
import { apply, availableVarieties, hiveRates, initialState, reveal, keyOf, levelThreshold, planetAllowance, type GameState, type Planet } from './engine';
import { eq, gt } from './num';
import { laid } from './spirit.test-helper';

/** A game with `hours` of credited ☉ time: Citrinitas (♄ unsealed, one swarm) unless `arc` says Albedo. */
function withSun(hours: number, arc: 'Albedo' | 'Citrinitas' = 'Citrinitas'): GameState {
  const s = initialState();
  const unsealed: Planet[] = arc === 'Citrinitas' ? ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'] : ['Mercury', 'Venus', 'Mars', 'Jupiter'];
  return { ...s, swarms: 1, unsealed, planetTime: { Sun: hours * 3600 } };
}

describe('Shemesh (☉’s third variety): granted', () => {
  it('is available from ☉ level 7 in Citrinitas, after Sol and Helios', () => {
    expect(availableVarieties(withSun(levelThreshold(7, 'Sun') - 0.01), 'Sun')).toEqual(['Sol', 'Helios']);
    expect(availableVarieties(withSun(levelThreshold(7, 'Sun')), 'Sun')).toEqual(['Sol', 'Helios', 'Shemesh']);
  });

  it('is not available at ☉ level 7 in Albedo', () => {
    expect(availableVarieties(withSun(levelThreshold(12, 'Sun'), 'Albedo'), 'Sun')).toEqual(['Sol', 'Helios']);
  });

  it('is placed once granted, and refused before', () => {
    const place = (s: GameState) => apply(s, { type: 'place', variety: 'Shemesh', cell: { q: 1, r: 0 }, at: 0 }).hive.contents['1,0'];
    expect(place(withSun(levelThreshold(7, 'Sun') - 0.01))).toBeUndefined();
    expect(place(withSun(levelThreshold(7, 'Sun'), 'Albedo'))).toBeUndefined();
    expect(place(withSun(levelThreshold(7, 'Sun')))).toEqual({ kind: 'glyph', planet: 'Sun', variety: 'Shemesh' });
  });

  it('reveals its Grimoire entry once granted, in place of the ☉ level-7 variety-to-come entry', () => {
    expect(reveal(withSun(levelThreshold(7, 'Sun') - 0.01)).grimoire.appeared).not.toContain('Shemesh');
    const appeared = reveal(withSun(levelThreshold(7, 'Sun'))).grimoire.appeared;
    expect(appeared).toContain('Shemesh');
    expect(appeared).not.toContain('Sun 7');
    // In Albedo the level is reached but the variety waits: the variety-to-come entry stands.
    expect(reveal(withSun(levelThreshold(7, 'Sun'), 'Albedo')).grimoire.appeared).toContain('Sun 7');
  });

  it('comes alongside the level’s +1 allowance, which the grant leaves unchanged', () => {
    // The opening ☉ 1 plus seven levels, in either arc.
    expect(planetAllowance(withSun(levelThreshold(7, 'Sun')), 'Sun')).toBe(8);
    expect(planetAllowance(withSun(levelThreshold(7, 'Sun'), 'Albedo'), 'Sun')).toBe(8);
    expect(planetAllowance(withSun(levelThreshold(12, 'Sun')), 'Sun')).toBe(13);
  });
});

const routeFrom = (s: GameState, k: string) => hiveRates(s).routes.find((r) => keyOf(r.source) === k)!;
const EVERY_SIGN = { Aries: 10, Leo: 10, Sagittarius: 10, Taurus: 10, Virgo: 10, Capricorn: 10, Gemini: 10, Libra: 10, Aquarius: 10, Cancer: 10, Scorpio: 10, Pisces: 10 };

describe('Shemesh: Spirit at the Heart', () => {
  /** Shemesh on ring 1 (1,0), sending into the Heart, with a Sol behind it on (2,0). */
  const AT_HEART = { '1,0': 'Shemesh', '2,0': 'Sol' } as const;

  it('turns the qi it sends into the Heart Spirit: its own and the route it passes on', () => {
    const s = laid(AT_HEART);
    expect(routeFrom(s, '2,0').tints).toEqual([null, 'Fire', 'Spirit']);
    expect(routeFrom(s, '1,0').tints).toEqual(['Fire', 'Spirit']);
    const rates = hiveRates(s);
    expect(gt(rates.spirit, 0)).toBe(true);
    expect(rates.byCell['1,0']?.meeting).toBe(false);
  });

  it('makes honey of that Spirit with no triplicity bonus, whatever the signs', () => {
    const rates = hiveRates({ ...laid(AT_HEART), zodiac: EVERY_SIGN });
    expect(eq(rates.honey, rates.spirit)).toBe(true);
    // The same cells with a Sol in its place arrive raw, counted as Fire, and take ♈♌♐'s bonus.
    const plain = hiveRates({ ...laid({ '1,0': 'Sol', '2,0': 'Sol' }), zodiac: EVERY_SIGN });
    expect(eq(plain.spirit, 0)).toBe(true);
    expect(gt(plain.honey, rates.honey)).toBe(true);
  });

  it('makes no Spirit from further out: the qi it sends on reaches the Heart through another glyph', () => {
    const s = laid({ '2,0': 'Shemesh', '1,0': 'Hermes' });
    expect(routeFrom(s, '2,0').tints).toEqual(['Fire', 'Air', 'Air']);
    expect(eq(hiveRates(s).spirit, 0)).toBe(true);
  });
});
