import { describe, expect, it } from 'vitest';
import { availableVarieties, hiveRates, initialState, levelThreshold, planetAllowance, reveal, type GameState, type Planet, type Variety } from './engine';
import { TUNING } from './catalogue';
import { FOUR, THREE, laid } from './spirit.test-helper';

/** A game with ♃ and ♄ unsealed and `hours` of credited ♃ time: Citrinitas, or Rubedo once the Abyss is `crossed`. */
function jupiterAt(hours: number, crossed: boolean): GameState {
  const s = initialState();
  const unsealed: Planet[] = ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'];
  return { ...s, swarms: 3, unsealed, abyssCrossed: crossed, planetTime: { Jupiter: hours * 3600 } };
}

/** The opening hive in Rubedo: the Abyss crossed, so Spirit forms and the Rubedo rules hold. */
const rubedo = (): GameState => jupiterAt(0, true);

describe('Marduk and Tzedek (♃’s second and third varieties): granted', () => {
  it('Marduk comes at ♃ level 3 in Rubedo, Tzedek at level 7, after Zeus', () => {
    expect(availableVarieties(jupiterAt(levelThreshold(3, 'Jupiter') - 0.01, true), 'Jupiter')).toEqual(['Zeus']);
    expect(availableVarieties(jupiterAt(levelThreshold(3, 'Jupiter'), true), 'Jupiter')).toEqual(['Zeus', 'Marduk']);
    expect(availableVarieties(jupiterAt(levelThreshold(7, 'Jupiter') - 0.01, true), 'Jupiter')).toEqual(['Zeus', 'Marduk']);
    expect(availableVarieties(jupiterAt(levelThreshold(7, 'Jupiter'), true), 'Jupiter')).toEqual(['Zeus', 'Marduk', 'Tzedek']);
  });

  it('neither is available before Rubedo, whatever ♃’s level', () => {
    expect(availableVarieties(jupiterAt(levelThreshold(12, 'Jupiter'), false), 'Jupiter')).toEqual(['Zeus']);
    const albedo: GameState = { ...initialState(), swarms: 1, unsealed: ['Mercury', 'Venus', 'Mars', 'Jupiter'], planetTime: { Jupiter: levelThreshold(12, 'Jupiter') * 3600 } };
    expect(availableVarieties(albedo, 'Jupiter')).toEqual(['Zeus']);
  });

  it('the grants leave the allowance unchanged', () => {
    // Unsealed (1) + seven levels (7), in either arc.
    expect(planetAllowance(jupiterAt(levelThreshold(7, 'Jupiter'), true), 'Jupiter')).toBe(8);
    expect(planetAllowance(jupiterAt(levelThreshold(7, 'Jupiter'), false), 'Jupiter')).toBe(8);
  });

  it('each Grimoire entry appears once granted, in place of its variety-to-come entry', () => {
    const citrinitas = reveal(jupiterAt(levelThreshold(7, 'Jupiter'), false)).grimoire.appeared;
    expect(citrinitas).not.toContain('Marduk');
    expect(citrinitas).not.toContain('Tzedek');
    expect(citrinitas).toContain('Jupiter 3');
    const third = reveal(jupiterAt(levelThreshold(3, 'Jupiter'), true)).grimoire.appeared;
    expect(third).toContain('Marduk');
    expect(third).not.toContain('Tzedek');
    expect(third).not.toContain('Jupiter 3');
    const seventh = reveal(jupiterAt(levelThreshold(7, 'Jupiter'), true)).grimoire.appeared;
    expect(seventh).toContain('Tzedek');
    expect(seventh).not.toContain('Jupiter 7');
  });
});

describe('Marduk (♃): amplifies routes within two cells', () => {
  /** Sol (3,0) → Hermes (2,0) → Hermes (1,0) → Heart, with `v` alone at `at`, joined to nothing. */
  const honey = (v: Variety, at: string) => hiveRates(laid({ '3,0': 'Sol', '2,0': 'Hermes', '1,0': 'Hermes', [at]: v }, rubedo())).honey.toNumber();
  /** (0,2): two cells from both Hermeses, beside no glyph and not beside the Heart. */
  const TWO = '0,2';
  /** (-1,3): three cells from the nearest glyph of the route. */
  const THREE_AWAY = '-1,3';

  it('multiplies a route passing two cells from him by Zeus’s factor', () => {
    expect(honey('Marduk', TWO) / honey('Marduk', THREE_AWAY)).toBeCloseTo(TUNING.zeus, 9);
  });

  it('where a Zeus two cells away gives nothing', () => {
    expect(honey('Zeus', TWO) / honey('Zeus', THREE_AWAY)).toBeCloseTo(1, 9);
  });

  it('takes the factor once per walk, never again with a Zeus beside the route', () => {
    const rate = (extra: Record<string, Variety>) => hiveRates(laid({ '3,0': 'Sol', '2,0': 'Hermes', '1,0': 'Hermes', '1,-1': 'Zeus', ...extra }, rubedo())).honey.toNumber();
    expect(rate({ [TWO]: 'Marduk' }) / rate({ [THREE_AWAY]: 'Marduk' })).toBeCloseTo(1, 9);
  });
});

describe('Tzedek (♃): the Spirit carrier widens a meeting', () => {
  /**
   * FOUR's meeting at M (2,0), and a third Sol (0,2) whose route runs through
   * X (1,1), beside M, then Luna (1,0) into the Heart, missing M.
   */
  const withX = (v: Variety) => laid({ ...FOUR, '0,2': 'Sol', '1,1': v }, rubedo());
  const spirit = (s: GameState) => hiveRates(s).spirit.toNumber();

  it('turns Spirit the qi leaving Tzedek and the glyphs beside him, so more Spirit fills the Stone than with Hermes in his place', () => {
    const plain = hiveRates(withX('Hermes'));
    const carried = hiveRates(withX('Tzedek'));
    expect(plain.byCell['1,1']!.spirit.toNumber()).toBe(0);
    expect(carried.byCell['1,1']!.spirit.toNumber()).toBeGreaterThan(0);
    // Luna (1,0), beside him, now passes on Ares's walk as Spirit too.
    expect(carried.byCell['1,0']!.spirit.toNumber()).toBeGreaterThan(plain.byCell['1,0']!.spirit.toNumber());
    expect(spirit(withX('Tzedek'))).toBeGreaterThan(spirit(withX('Hermes')));
  });

  it('is not itself a meeting: only the true meetings are marked', () => {
    expect(hiveRates(withX('Tzedek')).byCell['1,1']!.meeting).toBe(false);
    expect(hiveRates(withX('Tzedek')).byCell['2,0']!.meeting).toBe(true);
  });

  it('with no meeting at him or beside him, widens nothing', () => {
    const s = laid({ ...THREE, '0,2': 'Sol', '1,1': 'Tzedek' }, rubedo());
    expect(spirit(s)).toBe(0);
  });

  it('before Spirit forms, widens nothing', () => {
    const early = laid({ ...FOUR, '0,2': 'Sol', '1,1': 'Tzedek' }, { ...initialState() });
    expect(spirit(early)).toBe(0);
  });
});
