import { describe, expect, it } from 'vitest';
import { focusHoney, keyOf, purchaseGain, type Hex } from './engine';
import { div, toNumber } from './num';
import { all, crossed, laid, scenario, swarmed, unsealed, withHoney, withPlanetTime } from './scenario.test-helper';

const A: Hex = { q: 1, r: 0 };

/** Sol alone beside the Heart: its raw qi arrives untinted, through one ☉ glyph. */
const LONE_SOL = laid({ [keyOf(A)]: 'Sol' });
/** Sol on (2,0) behind Luna on A: the qi arrives Water. */
const WATER = laid({ [keyOf(A)]: 'Luna', '2,0': 'Sol' });

describe('purchaseGain: the honey/s a purchase would add in a focus session on this layout (#201)', () => {
  it('is 10% of the honey/s for raw qi’s level on a lone Sol, the slower curve, and nothing for 🜂 (spec 19)', () => {
    const s = scenario(LONE_SOL);
    expect(toNumber(div(purchaseGain(s, { kind: 'element', element: 'Raw' }), focusHoney(s)))).toBeCloseTo(0.1, 9);
    expect(toNumber(purchaseGain(s, { kind: 'element', element: 'Fire' }))).toBe(0);
  });

  it('is 25% of the honey/s for 🜄 where the qi arrives Water, and nothing for raw qi there', () => {
    const s = scenario(WATER);
    expect(toNumber(div(purchaseGain(s, { kind: 'element', element: 'Water' }), focusHoney(s)))).toBeCloseTo(0.25, 9);
    expect(toNumber(purchaseGain(s, { kind: 'element', element: 'Raw' }))).toBe(0);
  });

  it('is nothing for a sign, which has no effect until it acts by its modality (#207): ♌ Leo on a lone Sol', () => {
    expect(toNumber(purchaseGain(scenario(LONE_SOL), { kind: 'sign', sign: 'Leo' }))).toBe(0);
  });

  it('is the same whether the honey covers the level or not, and spends none', () => {
    const broke = scenario(LONE_SOL, withHoney(0));
    const rich = scenario(LONE_SOL, withHoney(1e6));
    expect(toNumber(purchaseGain(broke, { kind: 'element', element: 'Raw' }))).toBeGreaterThan(0);
    expect(toNumber(purchaseGain(broke, { kind: 'element', element: 'Raw' }))).toBe(toNumber(purchaseGain(rich, { kind: 'element', element: 'Raw' })));
    expect(toNumber(broke.honey)).toBe(0);
    expect(broke.elements.Raw ?? 0).toBe(0);
  });
});

describe('purchaseGain for a decan', () => {
  /** A radius-5 hive with ☿ levelled: room on r = 0 for Sol beyond three ☿. */
  const RUBEDO = all(unsealed('Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'), crossed(), swarmed(1), withPlanetTime({ Mercury: 1e7 }));
  /** Sol on r = 0 with `hermes` ☿ between it and the Heart, so its one route runs through them all. */
  const SOL_THROUGH_HERMES = (hermes: number) =>
    laid({ [`${hermes + 1},0`]: 'Sol', ...Object.fromEntries(Array.from({ length: hermes }, (_, i) => [`${i + 1},0`, 'Hermes' as const])) });

  it('is a fifth of the honey/s for ♍ III where three ☿ in a line carry the route: +20% a level on routes through its shape', () => {
    const s = scenario(RUBEDO, SOL_THROUGH_HERMES(3));
    expect(toNumber(div(purchaseGain(s, { kind: 'decan', decan: 'Virgo III' }), focusHoney(s)))).toBeCloseTo(0.2, 9);
  });

  it('is nothing for ♍ III where only two ☿ stand on the route: its shape is not formed', () => {
    const s = scenario(RUBEDO, SOL_THROUGH_HERMES(2));
    expect(toNumber(focusHoney(s))).toBeGreaterThan(0);
    expect(toNumber(purchaseGain(s, { kind: 'decan', decan: 'Virgo III' }))).toBe(0);
  });
});
