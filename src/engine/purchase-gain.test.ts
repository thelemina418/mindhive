import { describe, expect, it } from 'vitest';
import { focusHoney, keyOf, purchaseGain, type Hex } from './engine';
import { div, toNumber } from './num';
import { all, crossed, laid, scenario, swarmed, unsealed, withHoney, withPlanetTime } from './scenario.test-helper';

const A: Hex = { q: 1, r: 0 };

/** Sol alone beside the Heart: raw qi through one ☉ glyph, so a ☉ sign touches every route and a ☽ sign none. */
const LONE_SOL = laid({ [keyOf(A)]: 'Sol' });

describe('purchaseGain: the honey/s a purchase would add in a focus session on this layout (#201)', () => {
  it('is 37.5% of the honey/s for ♌ Leo on a lone Sol: ×1.25 on every route through a ☉ glyph, ×1.1 on Fire honey, which raw qi counts as (ADR 0004)', () => {
    const s = scenario(LONE_SOL);
    expect(toNumber(div(purchaseGain(s, { kind: 'sign', sign: 'Leo' }), focusHoney(s)))).toBeCloseTo(1.25 * 1.1 - 1, 9);
  });

  it('is nothing for ♋ Cancer on a lone Sol: no ☽ glyph and no Water qi on the layout', () => {
    expect(toNumber(purchaseGain(scenario(LONE_SOL), { kind: 'sign', sign: 'Cancer' }))).toBe(0);
  });

  it('is the same whether the honey covers the level or not, and spends none', () => {
    const broke = scenario(LONE_SOL, withHoney(0));
    const rich = scenario(LONE_SOL, withHoney(1e6));
    expect(toNumber(purchaseGain(broke, { kind: 'sign', sign: 'Leo' }))).toBeGreaterThan(0);
    expect(toNumber(purchaseGain(broke, { kind: 'sign', sign: 'Leo' }))).toBe(toNumber(purchaseGain(rich, { kind: 'sign', sign: 'Leo' })));
    expect(toNumber(broke.honey)).toBe(0);
    expect(broke.zodiac.Leo ?? 0).toBe(0);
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
