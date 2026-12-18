import { describe, expect, it } from 'vitest';
import { advance, bees, CONCEPTS, grimoireEntries, hatchingNow, HEART, posts, TUNING, warmth, warmthAt, type GameState } from './engine';
import { acted, habited } from './cadence.test-helper';

/** A new game with a nursery on 1,0 (warmth 0.7, level 0) and `nurses` bees moved to it by hand. */
const nursed = (nurses: number): GameState => acted(habited(), { type: 'place', kind: 'nursery', cell: '1,0', at: 0 }, { type: 'moveBees', caste: 'nurses', bees: nurses, at: 0 });

describe('the Grimoire’s Nurse (spec 03, Grimoire; spec 02, The tended hive)', () => {
  it('lists it, after Nectary, only once the hive keeps a nurse or has room for one, in a nursery', () => {
    const listed = (s: GameState) => grimoireEntries(s).map((e) => e.concept);
    // ♃'s level 3 no longer grants the nurse: three hours of it change nothing.
    expect(listed(habited())).not.toContain('Nurse');
    expect(listed({ ...habited(), planetTime: { Jupiter: 3 * 3600 } })).not.toContain('Nurse');
    expect(listed(acted(habited(), { type: 'place', kind: 'nursery', cell: '1,0', at: 0 }))).toContain('Nurse');
    expect(CONCEPTS.indexOf('Nurse')).toBe(CONCEPTS.indexOf('Nectary') + 1);
  });
});

describe('the nurses at work (spec 02, The tended hive, Each step 1)', () => {
  it('each nurse adds `nurse.hatch` bees/s at its nursery’s warmth to the hatching, so the brood grows faster', () => {
    // A new game's 12 bees, 3 of them nurses in a nursery at warmth 0.7; nothing multiplies the hatching (no brood strength, Quickening, Ascesis or ♃ level).
    const s = nursed(3);
    expect(bees(s)).toMatchObject({ total: 12, builders: 2, nurses: 3 });
    expect(warmthAt(warmth(s), '1,0')).toBeCloseTo(0.7, 12);
    // 1/300 + 3 × 0.7/300 = 3.1/300 bees/s, against 1/300 without them.
    expect(hatchingNow(s)).toBeCloseTo(TUNING.brood.hatch + 3 * 0.7 * TUNING.nurse.hatch, 12);
    expect(hatchingNow(habited())).toBeCloseTo(TUNING.brood.hatch, 12);
    // Over the first 60 played seconds, before a builder lifts the nursery's cell a level: 0.62 bees with them, 0.2 without.
    const grown = (g: GameState) => advance(g, 60, 'focus').hive.brood - g.hive.brood;
    expect(grown(s)).toBeCloseTo(0.62, 9);
    expect(grown(habited())).toBeCloseTo(0.2, 9);
  });

  it('are posted at the Heart, and nowhere else', () => {
    const s = nursed(3);
    expect(posts(s)[HEART]!.nurses).toBe(3);
    expect(Object.entries(posts(s)).filter(([key, p]) => key !== HEART && p.nurses > 0)).toEqual([]);
  });
});
