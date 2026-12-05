import { describe, expect, it } from 'vitest';
import { focusHoney, focusHoneyGain, keyOf, type Hex } from './engine';
import { sub, toNumber } from './num';
import { all, focusing, inBreather, laid, passed, scenario } from './scenario.test-helper';

const A: Hex = { q: 1, r: 0 };
const B: Hex = { q: 2, r: 0 };

/** Sol beside the Heart and Luna beyond it: a layout that makes honey. */
const SOL_AND_LUNA = laid({ [keyOf(A)]: 'Sol', [keyOf(B)]: 'Luna' });

describe('focusHoney: honey/s in a focus session for this layout (GLOSSARY Ledger)', () => {
  it('is in tending what a focus session on the same layout earns each second', () => {
    const tending = scenario(SOL_AND_LUNA);
    const begun = all(SOL_AND_LUNA, focusing(25, 0))(scenario());
    const after = passed(60)(begun);
    const perSecond = toNumber(sub(after.honey, begun.honey)) / 60;
    expect(perSecond).toBeGreaterThan(0);
    expect(toNumber(focusHoney(tending)) / perSecond).toBeCloseTo(1, 6);
  });

  it('stays the focus rate in a breather, not the breather rate', () => {
    const tending = scenario(SOL_AND_LUNA);
    const breathing = scenario(SOL_AND_LUNA, inBreather(0));
    expect(breathing.session.mode).toBe('breather');
    expect(toNumber(focusHoney(breathing)) / toNumber(focusHoney(tending))).toBeCloseTo(1, 6);
  });
});

describe('focusHoneyGain: what an action would change that rate by', () => {
  it('is positive for a glyph that adds a route to the Heart', () => {
    const s = scenario();
    expect(toNumber(focusHoney(s))).toBe(0);
    expect(toNumber(focusHoneyGain(s, { type: 'place', variety: 'Sol', cell: A, at: 0 }))).toBeGreaterThan(0);
  });

  it('is negative for a glyph moved away from the Heart, through the drain', () => {
    const s = scenario(laid({ [keyOf(A)]: 'Sol' }));
    expect(toNumber(focusHoneyGain(s, { type: 'move', from: A, to: B, at: 0 }))).toBeLessThan(0);
  });

  it('is zero for an action the game refuses', () => {
    const s = scenario(SOL_AND_LUNA);
    expect(toNumber(focusHoneyGain(s, { type: 'place', variety: 'Sol', cell: { q: 5, r: 0 }, at: 0 }))).toBe(0);
  });
});
