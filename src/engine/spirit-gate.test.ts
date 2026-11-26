import { describe, expect, it } from 'vitest';
import { arcRules, disclosure, grimoireEntries, hiveRates, initialState, reveal, type GameState, type Planet } from './engine';
import { eq } from './num';
import { FOUR, laid } from './spirit.test-helper';

const at = (swarms: number, unsealed: Planet[]): GameState => ({ ...initialState(), swarms, unsealed });
const ALBEDO_ALL_BUT_SATURN: Planet[] = ['Mercury', 'Venus', 'Mars', 'Jupiter'];

describe('Spirit before ♄ is unsealed (spec 07: nothing of Citrinitas shown before)', () => {
  it('forms in no arc but Citrinitas', () => {
    expect(arcRules('Nigredo').spirit).toBe(false);
    expect(arcRules('Albedo').spirit).toBe(false);
    expect(arcRules('Citrinitas').spirit).toBe(true);
  });

  it('makes no meeting and no Spirit in Albedo, though all four elements meet', () => {
    const rates = hiveRates(laid(FOUR, at(3, ALBEDO_ALL_BUT_SATURN)));
    expect(eq(rates.spirit, 0)).toBe(true);
    expect(Object.values(rates.byCell).some((c) => c.meeting)).toBe(false);
    expect(rates.routes.flatMap((r) => r.tints ?? []).includes('Spirit')).toBe(false);
  });

  it('keeps the Spirit Grimoire entry and disclosure back in Albedo', () => {
    const s = reveal(laid(FOUR, at(3, ALBEDO_ALL_BUT_SATURN)));
    expect(grimoireEntries(s).some((e) => e.concept === 'Spirit')).toBe(false);
    expect(disclosure(s)).not.toContain('spirit');
  });

  it('forms once ♄ is unsealed, in the very hive it fell in', () => {
    expect(eq(hiveRates(laid(FOUR, at(3, [...ALBEDO_ALL_BUT_SATURN, 'Saturn']))).spirit, 0)).toBe(false);
  });
});
