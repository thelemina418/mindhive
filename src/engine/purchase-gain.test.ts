import { describe, expect, it } from 'vitest';
import { focusHoney, keyOf, purchaseGain, type Hex } from './engine';
import { div, toNumber } from './num';
import { laid, scenario, withHoney } from './scenario.test-helper';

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
