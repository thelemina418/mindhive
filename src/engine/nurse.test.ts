import { describe, expect, it } from 'vitest';
import { advance, bees, CONCEPTS, grimoireEntries, hatchingNow, HEART, posts, TUNING, type GameState } from './engine';
import { habited } from './cadence.test-helper';

/** `state` keeping `nurses` nurses among its bees: no play makes one until a nursery stands (#342), so they are spread. */
const nursed = (nurses: number, state: GameState = habited()): GameState => ({ ...state, hive: { ...state.hive, nurses } });

describe('the Grimoire’s Nurse (spec 03, Grimoire; spec 02, The tended hive)', () => {
  it('lists it, after Nectary, only once the hive keeps a nurse or has room for one, which a new game never has', () => {
    const listed = (s: GameState) => grimoireEntries(s).map((e) => e.concept);
    // ♃'s level 3 no longer grants the nurse: three hours of it change nothing.
    expect(listed(habited())).not.toContain('Nurse');
    expect(listed({ ...habited(), planetTime: { Jupiter: 3 * 3600 } })).not.toContain('Nurse');
    expect(listed(nursed(1))).toContain('Nurse');
    expect(CONCEPTS.indexOf('Nurse')).toBe(CONCEPTS.indexOf('Nectary') + 1);
  });
});

describe('the nurses at work (spec 02, The tended hive, Each step 1)', () => {
  it('each nurse adds `nurse.hatch` bees/s to the hatching, so the brood grows faster', () => {
    // A new game's 12 bees, 3 of them nurses; nothing multiplies the hatching (no brood strength, Quickening, Ascesis or ♃ level).
    const s = nursed(3);
    expect(bees(s)).toMatchObject({ total: 12, builders: 2, nurses: 3 });
    // 1/300 + 3 × 1/300 = 4/300 bees/s, against 1/300 without them.
    expect(hatchingNow(s)).toBeCloseTo(TUNING.brood.hatch + 3 * TUNING.nurse.hatch, 12);
    expect(hatchingNow(habited())).toBeCloseTo(TUNING.brood.hatch, 12);
    const grown = (g: GameState) => advance(g, 600, 'focus').hive.brood - g.hive.brood;
    // Over 600 played seconds: 8 bees with them, 2 without.
    expect(grown(s)).toBeCloseTo(8, 9);
    expect(grown(habited())).toBeCloseTo(2, 9);
  });

  it('are posted at the Heart, and nowhere else', () => {
    const s = nursed(3);
    expect(posts(s)[HEART]!.nurses).toBe(3);
    expect(Object.entries(posts(s)).filter(([key, p]) => key !== HEART && p.nurses > 0)).toEqual([]);
  });
});
