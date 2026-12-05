/** Signs act by modality, nested under their element (spec 19, #207): the Zodiac table, the Inspector and the Heart's breakdown. */
import { describe, expect, it } from 'vitest';
import { signal } from '@preact/signals';
import { App } from './App';
import { findAll } from './vnode.test-helper';
import { heartReadout, inspectSign } from './inspectReadouts';
import { apply, hiveRates, type GameState, type Hex } from '../engine/engine';
import { inAlbedo, scenario, unsealed, withSigns } from '../engine/scenario.test-helper';
import { aside } from '../engine/target.test-helper';

const tab = (state: GameState) => {
  const tree = App({ state: signal(state), dispatch: () => {}, now: () => 0, picked: signal(null), drag: signal(null), inspected: signal(null), glance: signal(null), begin: signal(null) });
  return findAll(tree, (n) => n.props.class === 'zodiac')[0]!;
};

const A: Hex = { q: 1, r: 0 };
const B: Hex = { q: 2, r: 0 };
/** Sol on B behind Luna on A: 1.008 Water qi/s reaches the Heart. */
const water = (s: GameState): GameState => aside([{ type: 'place', variety: 'Sol', cell: B, at: 0 } as const, { type: 'place', variety: 'Luna', cell: A, at: 0 } as const].reduce(apply, s));

describe('the signs in the Zodiac table', () => {
  it('stand under their element, in the element levels’ order, each element’s cardinal, fixed then mutable sign', () => {
    const groups = findAll(tab(scenario()), (n) => n.type === 'tbody');
    expect(groups.map((g) => g.props['aria-label'])).toEqual(['🜂 Fire signs', '🜄 Water signs', '🜁 Air signs', '🜃 Earth signs']);
    expect(groups.map((g) => findAll(g, (n) => n.type === 'tr').map((r) => r.props['data-sign']))).toEqual([
      ['Aries', 'Leo', 'Sagittarius'],
      ['Cancer', 'Scorpio', 'Pisces'],
      ['Libra', 'Aquarius', 'Gemini'],
      ['Capricorn', 'Taurus', 'Virgo'],
    ]);
  });
});

describe('an open sign in the Inspector', () => {
  it('says what its modality does to its element’s qi, after the honey/s a level adds', () => {
    const s = scenario(inAlbedo, unsealed('Mercury', 'Venus'), water);
    expect(inspectSign('Cancer', s)[2]).toBe('Cardinal · each glyph tinting 🜄 adds +10% of its route’s qi a level');
    expect(inspectSign('Leo', s)[2]).toBe('Fixed · 🜂 qi +25% a level, once per route');
    expect(inspectSign('Gemini', s)[2]).toBe('Mutable · 🜁 qi retinted keeps +25% a level, and is drained less');
  });
});

describe('the Heart’s breakdown', () => {
  it('lists each modality that changes a route among the factors along it, at its strongest on any route', () => {
    const s = scenario(water, withSigns({ Scorpio: 1, Cancer: 1 }));
    expect(heartReadout(s, hiveRates(s)).along).toEqual(['Sulphur ×2 on the longest route', 'Cardinal ×1.07', 'Fixed ×1.25']);
  });
});
