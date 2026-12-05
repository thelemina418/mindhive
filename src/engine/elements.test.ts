import { describe, expect, it } from 'vitest';
import { apply, ELEMENT_LEVELS, elementCost, elementWorth, hiveRates, permits, type Action, type GameState, type Hex } from './engine';
import { toNumber } from './num';
import { acted, all, focusing, scenario, withHoney, withSigns, type Step } from './scenario.test-helper';
import { aside } from './target.test-helper';

const A: Hex = { q: 1, r: 0 };
const B: Hex = { q: 2, r: 0 };
const place = (variety: 'Sol' | 'Luna', cell: Hex): Action => ({ type: 'place', variety, cell, at: 0 });
/** Sol on A beside the Heart: 1.6 raw qi/s arrives. */
const raw: Step = (s) => aside(apply(s, place('Sol', A)));
/** Sol on B behind Luna on A: 1.26 Water qi/s leaves Luna, 1.008 after its drain. */
const water: Step = (s) => aside([place('Sol', B), place('Luna', A)].reduce(apply, s));
const buy = (element: (typeof ELEMENT_LEVELS)[number], max = false): Step => acted({ type: 'buyElement', element, max, at: 0 });
const honeyOf = (s: GameState): number => toNumber(hiveRates(s).honey);
const costOf = (s: GameState, element: (typeof ELEMENT_LEVELS)[number]): number => toNumber(elementCost(s, element));

describe('the element levels', () => {
  it('are five, the four elements and raw qi, each at level 0 in a fresh game', () => {
    expect(ELEMENT_LEVELS).toEqual(['Fire', 'Water', 'Air', 'Earth', 'Raw']);
    const s = scenario();
    expect(ELEMENT_LEVELS.map((e) => s.elements[e] ?? 0)).toEqual([0, 0, 0, 0, 0]);
  });

  it('cost raw 50, 🜂 and 🜄 80, 🜁 2 000 and 🜃 3 500 at first, each ×1.6 a level', () => {
    const s = scenario();
    expect(ELEMENT_LEVELS.map((e) => costOf(s, e))).toEqual([80, 80, 2000, 3500, 50]);
    expect(costOf(scenario(withHoney(130), buy('Raw'), buy('Raw')), 'Raw')).toBeCloseTo(128);
  });

  it('are bought a level at a time with honey, from the start', () => {
    const s = scenario(withHoney(100), buy('Fire'));
    expect(s.elements.Fire).toBe(1);
    expect(toNumber(s.honey)).toBeCloseTo(20);
  });

  it('buy as many levels as honey covers with max: 130 honey buys raw twice', () => {
    const s = scenario(withHoney(130), buy('Raw', true));
    expect(s.elements.Raw).toBe(2);
    expect(toNumber(s.honey)).toBeCloseTo(0);
  });

  it('are refused when honey falls short, and in a focus session', () => {
    const short = scenario(withHoney(79));
    expect(apply(short, { type: 'buyElement', element: 'Fire', max: false, at: 0 })).toBe(short);
    const focused = scenario(withHoney(1000), focusing());
    expect(permits(focused, { type: 'buyElement', element: 'Fire', max: false })).not.toBe(true);
  });
});

describe('what qi is worth at the Heart', () => {
  it('raises an element’s qi by 25% a level and raw qi by 10%', () => {
    expect([0, 1, 3].map((level) => elementWorth({ Fire: level }, 'Fire'))).toEqual([1, 1.25, 1.75]);
    expect(elementWorth({ Raw: 2 }, null)).toBeCloseTo(1.2);
    expect(elementWorth({ Fire: 4, Water: 4, Air: 4, Earth: 4, Raw: 4 }, 'Spirit')).toBe(1);
  });

  it('makes raw qi ×1.1 honey for a level of raw: 1.6 raw qi/s into 1.76 honey/s, and Fire leaves it alone', () => {
    expect(honeyOf(scenario(raw, withHoney(50), buy('Raw')))).toBeCloseTo(1.76);
    expect(honeyOf(scenario(raw, withHoney(80), buy('Fire')))).toBeCloseTo(1.6);
  });

  it('makes Water qi ×1.25 for a level of 🜄: 1.008 Water qi/s into 1.26 honey/s', () => {
    expect(honeyOf(scenario(water, withHoney(80), buy('Water')))).toBeCloseTo(1.26);
    expect(honeyOf(scenario(water, withHoney(80), buy('Fire')))).toBeCloseTo(1.008);
  });
});

describe('the signs, under the element levels', () => {
  it('no longer strengthen their ruler nor add honey to their element: Leo 3 and Aries 2 leave raw qi at 1.6 honey/s', () => {
    expect(honeyOf(scenario(raw, withSigns({ Leo: 3, Aries: 2 })))).toBeCloseTo(1.6);
  });

  it('no longer add honey to Water qi: Cancer 3 leaves 1.008', () => {
    expect(honeyOf(scenario(water, all(withSigns({ Cancer: 3 }))))).toBeCloseTo(1.008);
  });
});
