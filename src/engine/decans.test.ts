/** The decans (spec 07): the 36 decans, their reveal, costs and buying. */
import { describe, expect, it } from 'vitest';
import { apply, disclosure, grimoireEntries, decanCost, decanEffect, DECANS, decanMaxBuy, initialState, isDecan, NONE_AWAY, reveal, type GameState, type Planet } from './engine';
import { D } from './num';
import { startFocus } from './focus.test-helper';
import { swarm } from './swarm';

/** A game in Citrinitas: ♄ unsealed after a swarm, made by editing the public state, its Grimoire concepts revealed. */
const citrinitas = (over: Partial<GameState> = {}): GameState =>
  reveal({ ...initialState(), swarms: 1, unsealed: ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'], ...over });

describe('the 36 decans', () => {
  it('are three per sign, in zodiac order, numbered I to III', () => {
    expect(DECANS).toHaveLength(36);
    expect(DECANS.slice(0, 4).map((d) => d.decan)).toEqual(['Aries I', 'Aries II', 'Aries III', 'Taurus I']);
    expect(DECANS.at(-1)!.decan).toBe('Pisces III');
  });

  it('are ruled in the Chaldean order of the Golden Dawn: ♈ ♂ ☉ ♀, ♉ ☿ ☽ ♄, and Pisces closing on ♂', () => {
    const rulers = (sign: string): Planet[] => DECANS.filter((d) => d.sign === sign).map((d) => d.ruler);
    expect(rulers('Aries')).toEqual(['Mars', 'Sun', 'Venus']);
    expect(rulers('Taurus')).toEqual(['Mercury', 'Moon', 'Saturn']);
    expect(rulers('Gemini')).toEqual(['Jupiter', 'Mars', 'Sun']);
    expect(rulers('Cancer')).toEqual(['Venus', 'Mercury', 'Moon']);
    expect(rulers('Leo')).toEqual(['Saturn', 'Jupiter', 'Mars']);
    expect(rulers('Pisces')).toEqual(['Saturn', 'Jupiter', 'Mars']);
  });

  it('each have one effect line and one shape', () => {
    for (const d of DECANS) {
      expect(d.line.length, d.decan).toBeGreaterThan(0);
      expect(['ring', 'line', 'triangle']).toContain(d.shape);
    }
  });

  it('are named by isDecan, and nothing else is', () => {
    expect(isDecan('Cancer III')).toBe(true);
    expect(isDecan('Cancer IV')).toBe(false);
    expect(isDecan('Leo')).toBe(false);
  });
});

/** `state` with Leo bought to level 10 and beyond, to show sign levels reveal nothing outside Citrinitas. */
const leoPastTen = (state: GameState): GameState => apply({ ...state, zodiac: { Leo: 9 }, honey: D(1e6) }, { type: 'buySign', sign: 'Leo', max: true, at: 0 });
const ALL_DECANS = DECANS.map((d) => d.decan);

describe('revealing decans', () => {
  it('reveals none before Citrinitas, whatever the sign levels', () => {
    const albedo = leoPastTen({ ...citrinitas(), unsealed: ['Mercury', 'Venus', 'Mars', 'Jupiter'] });
    expect(albedo.zodiac.Leo).toBeGreaterThanOrEqual(10);
    expect(albedo.revealedDecans).toEqual([]);
    expect(leoPastTen(initialState()).revealedDecans).toEqual([]);
  });

  it('reveals all 36 at once, in zodiac order, at the first action after ♄ falls', () => {
    // Signs on both sides of the old level-10 rule: their levels no longer matter.
    const before = { ...citrinitas(), unsealed: ['Mercury', 'Venus', 'Mars', 'Jupiter'] as Planet[], zodiac: { Leo: 12, Cancer: 10, Virgo: 9 } };
    // Any action settles the state; the ♄ sanctum falling is one, a no-op dismiss another.
    const after = apply({ ...before, unsealed: [...before.unsealed, 'Saturn'] }, { type: 'dismiss', at: 0 });
    expect(after.revealedDecans).toEqual(ALL_DECANS);
  });

  it('reveals them all even when every sign is at level 0, as just after a swarm', () => {
    const after = apply(citrinitas({ zodiac: {} }), { type: 'dismiss', at: 0 });
    expect(after.revealedDecans).toHaveLength(36);
  });

  it('keeps revealed decans across a swarm, and clears decan levels', () => {
    const s = { ...apply(citrinitas({ zodiac: { Leo: 3 } }), { type: 'dismiss', at: 0 }), decans: { 'Leo I': 2 } };
    const swarmed = apply(s, { type: 'swarm', at: 0 });
    expect(swarmed.swarms).toBe(2);
    expect(swarmed.revealedDecans).toEqual(ALL_DECANS);
    expect(swarmed.decans).toEqual({});
    expect(swarmed.zodiac).toEqual({});
  });

  it('are kept by the swarm itself, not only put back by the next settle', () => {
    // A v16 save from before #38, with only Leo's three revealed: the swarm step alone keeps exactly those.
    const s = citrinitas({ revealedDecans: ['Leo I', 'Leo II', 'Leo III'], decans: { 'Leo I': 2 } });
    expect(swarm(s, 0).revealedDecans).toEqual(['Leo I', 'Leo II', 'Leo III']);
  });
});

describe('buying decans', () => {
  const revealed = (honey: number, decans = {}) => citrinitas({ honey: D(honey), decans, revealedDecans: ALL_DECANS });
  const buy = (s: GameState, max = false) => apply(s, { type: 'buyDecan', decan: 'Leo I', max, at: 0 });

  it('costs base × growth^level: Leo I at 5 000, then ×1.8 a level', () => {
    expect(decanCost(citrinitas(), 'Leo I').toNumber()).toBe(5000);
    expect(decanCost(citrinitas({ decans: { 'Leo I': 2 } }), 'Leo I').toNumber()).toBeCloseTo(16_200, 6);
  });

  it('buys one level for exactly its cost, at the exact boundary', () => {
    const bought = buy(revealed(5000));
    expect(bought.decans['Leo I']).toBe(1);
    expect(bought.honey.toNumber()).toBe(0);
    const short = revealed(4999.999);
    expect(buy(short)).toBe(short);
  });

  it('buys as many levels as honey covers on max, at the exact boundary: 5 000 + 9 000 + 16 200', () => {
    expect(decanMaxBuy(revealed(30_200), 'Leo I')).toEqual({ count: 3, cost: D(30_200) });
    expect(decanMaxBuy(revealed(30_199.99), 'Leo I').count).toBe(2);
    const bought = buy(revealed(30_200), true);
    expect(bought.decans['Leo I']).toBe(3);
    expect(bought.honey.toNumber()).toBeCloseTo(0, 6);
  });

  it('is refused for a decan not yet revealed, as in a save loaded before its first action, and max-buys none of it', () => {
    const s = citrinitas({ honey: D(1e9), revealedDecans: ['Leo I'] });
    const hidden = apply(s, { type: 'buyDecan', decan: 'Cancer I', max: false, at: 0 });
    expect(hidden.decans).toEqual({});
    expect(hidden.honey).toEqual(s.honey);
    expect(decanMaxBuy(s, 'Cancer I')).toEqual({ count: 0, cost: D(0) });
  });

  it('is refused outside tending and while an honesty report is owed', () => {
    const focusing = startFocus(revealed(1e6), 0);
    expect(buy(focusing).decans).toEqual({});
    const owed = reveal({ ...revealed(1e6), honesty: { ...NONE_AWAY, awaySeconds: 60 } });
    expect(buy(owed)).toBe(owed);
  });

  it('adds bonus × level to its ruler on its shape, linear in the level', () => {
    expect(decanEffect({}, 'Leo I')).toBe(0);
    expect(decanEffect({ 'Leo I': 1 }, 'Leo I')).toBeCloseTo(0.2);
    expect(decanEffect({ 'Leo I': 3 }, 'Leo I')).toBeCloseTo(0.6);
    expect(decanEffect({ 'Virgo II': 2 }, 'Virgo II')).toBeCloseTo(1.2);
  });
});

describe('the decan row’s disclosure and Grimoire entry', () => {
  const concepts = (s: GameState) => grimoireEntries(s).map((e) => e.concept);

  it('are absent in Citrinitas before the first reveal', () => {
    const s = citrinitas();
    expect(disclosure(s)).not.toContain('decans');
    expect(concepts(s)).not.toContain('Decans');
  });

  it('appear at the first reveal, and stay after a swarm', () => {
    const revealed = apply(citrinitas(), { type: 'dismiss', at: 0 });
    expect(disclosure(revealed)).toContain('decans');
    expect(concepts(revealed)).toContain('Decans');
    const swarmed = apply(revealed, { type: 'swarm', at: 0 });
    expect(disclosure(swarmed)).toContain('decans');
  });
});
