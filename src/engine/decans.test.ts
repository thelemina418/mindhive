/** The decans (spec 07): the 36 decans and their reveal. */
import { describe, expect, it } from 'vitest';
import { apply, disclosure, grimoireEntries, DECANS, initialState, isDecan, reveal, type GameState, type Planet } from './engine';
import { D } from './num';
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

  it('keeps revealed decans across a swarm', () => {
    const s = apply(citrinitas({ zodiac: { Leo: 3 } }), { type: 'dismiss', at: 0 });
    const swarmed = apply(s, { type: 'swarm', at: 0 });
    expect(swarmed.swarms).toBe(2);
    expect(swarmed.revealedDecans).toEqual(ALL_DECANS);
    expect(swarmed.zodiac).toEqual({});
  });

  it('are kept by the swarm itself, not only put back by the next settle', () => {
    // A v16 save from before #38, with only Leo's three revealed: the swarm step alone keeps exactly those.
    const s = citrinitas({ revealedDecans: ['Leo I', 'Leo II', 'Leo III'] });
    expect(swarm(s, 0).revealedDecans).toEqual(['Leo I', 'Leo II', 'Leo III']);
  });
});

describe('the decans’ Grimoire entry', () => {
  const concepts = (s: GameState) => grimoireEntries(s).map((e) => e.concept);

  it('is absent in Citrinitas before the first reveal', () => {
    expect(concepts(citrinitas())).not.toContain('Decans');
  });

  it('appears at the first reveal, and stays after a swarm', () => {
    const revealed = apply(citrinitas(), { type: 'dismiss', at: 0 });
    expect(concepts(revealed)).toContain('Decans');
    expect(concepts(apply(revealed, { type: 'swarm', at: 0 }))).toContain('Decans');
  });

  it('never discloses a row of decans to buy: they are found on the map, not bought (#208)', () => {
    expect(disclosure(apply(citrinitas(), { type: 'dismiss', at: 0 }))).not.toContain('decans');
  });
});
