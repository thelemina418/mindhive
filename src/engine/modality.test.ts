/**
 * Signs act by modality (spec 19, #207, ADR 0015): cardinal generates, fixed
 * multiplies, mutable spreads, each on qi of its sign's element, read through
 * the hive's rates.
 */
import { describe, expect, it } from 'vitest';
import { hiveRates, initialState, purchaseGain, type Action, type GameState, type Hex, type SignLevels } from './engine';
import { TUNING } from './catalogue';
import { laidOut } from './target.test-helper';
import { laid, scenario, unsealed, withSigns } from './scenario.test-helper';
import { citrinitasState } from './abyss.test-helper';
import type { Sign } from './state';

const place = (variety: 'Sol' | 'Luna', cell: Hex): Action => ({ type: 'place', variety, cell, at: 0 });
/**
 * The first hive: Sol on (2,0) behind Luna on (1,0). 1 raw qi/s, ×2 by Sol's
 * Sulphur, ×0.9 by the drain there, ×0.7 by Luna's Salt as she tints it
 * Water, ×0.8 by the drain at Luna: 1.008 honey/s.
 */
const firstHive = (signs: SignLevels = {}): GameState => withSigns(signs)(laidOut(initialState(), place('Sol', { q: 2, r: 0 }), place('Luna', { q: 1, r: 0 })));
const honey = (s: GameState): number => hiveRates(s).honey.toNumber();

describe('a cardinal sign (♈ ♋ ♎ ♑)', () => {
  it('adds qi at each glyph tinting its element: ♋ adds 0.1 × level of the walk’s qi at Luna', () => {
    expect(honey(firstHive())).toBeCloseTo(1.008, 9);
    // (1.26 + 0.1) × 0.8
    expect(honey(firstHive({ Cancer: 1 }))).toBeCloseTo(1.088, 9);
    // (1.26 + 0.2) × 0.8
    expect(honey(firstHive({ Cancer: 2 }))).toBeCloseTo(1.168, 9);
  });
});

describe('a fixed sign (♉ ♌ ♏ ♒)', () => {
  it('multiplies its element’s qi once per route, where it is first tinted: ♏ ×1.25 a level', () => {
    expect(honey(firstHive({ Scorpio: 1 }))).toBeCloseTo(1.26, 9);
    expect(honey(firstHive({ Scorpio: 2 }))).toBeCloseTo(1.512, 9);
  });
});

describe('a mutable sign (♊ ♍ ♐ ♓)', () => {
  it('drains its element’s qi less: ♓ divides the drain on Water qi by 1 + 0.5 × level', () => {
    // 1.26 × (1 − 0.2 / 1.5)
    expect(honey(firstHive({ Pisces: 1 }))).toBeCloseTo(1.092, 9);
  });

  it('keeps part of its element’s worth after another tint: Water qi retinted Air takes ×1.25 a level of ♓, once', () => {
    // Sol (2,−2) → Luna (2,−1), tinting Water → Hermes (1,0), tinting Air → the Heart.
    const s = (signs: SignLevels) => scenario(unsealed('Mercury'), laid({ '2,-2': 'Sol', '2,-1': 'Luna', '1,0': 'Hermes' }), withSigns(signs));
    const walk = (signs: SignLevels) => hiveRates(s(signs)).walks.find((w) => w.own)!;
    expect(walk({}).tint).toBe('Air');
    expect(walk({ Pisces: 2 }).factors.filter((f) => f.factor === 'mutable').map((f) => f.ratio)).toEqual([1.5]);
    expect(walk({ Gemini: 2 }).factors.some((f) => f.factor === 'mutable')).toBe(false);
  });
});

describe('signs and the rates', () => {
  it('leave qi of another element, and raw qi, as it was: no Fire, Air or Earth sign touches the Water route', () => {
    const others: Sign[] = ['Aries', 'Leo', 'Sagittarius', 'Gemini', 'Libra', 'Aquarius', 'Taurus', 'Virgo', 'Capricorn'];
    expect(honey(firstHive(Object.fromEntries(others.map((s) => [s, 5]))))).toBeCloseTo(1.008, 9);
  });

  it('are recomputed when a sign level changes, and looked up while it stands', () => {
    const s = firstHive({ Cancer: 1 });
    const later: GameState = { ...s, clock: 5 };
    expect(hiveRates(later)).toBe(hiveRates(s));
    expect(hiveRates(withSigns({ Cancer: 2 })(s))).not.toBe(hiveRates(s));
  });

  it('give each sign’s next level its honey/s on the layout as it stands (#201): ♏’s next level on the first hive adds 0.252/s', () => {
    expect(purchaseGain(firstHive(), { kind: 'sign', sign: 'Scorpio' }).toNumber()).toBeCloseTo(0.252, 9);
    expect(purchaseGain(firstHive({ Scorpio: 1 }), { kind: 'sign', sign: 'Scorpio' }).toNumber()).toBeCloseTo(0.252, 9);
    expect(purchaseGain(firstHive(), { kind: 'sign', sign: 'Leo' }).toNumber()).toBe(0);
  });

  it('count a rectified sign’s levels × the tuned multiple: ♋ at 2, rectified, adds what 3 add unrectified', () => {
    const s = laidOut(citrinitasState(), place('Sol', { q: 2, r: 0 }), place('Luna', { q: 1, r: 0 }));
    const shell = s.hive.signShells.Cancer!;
    const fallen = { ...s, hive: { ...s.hive, cells: { ...s.hive.cells, [shell]: { kind: 'open' as const } } } };
    const gain = (state: GameState, Cancer: number) => honey({ ...state, zodiac: { Cancer } }) - honey(state);
    expect(TUNING.rectified.sign).toBe(1.5);
    expect(gain(fallen, 2)).toBeGreaterThan(0);
    expect(gain(fallen, 2)).toBeCloseTo(gain(s, 3), 9);
  });
});
