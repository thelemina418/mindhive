import { describe, expect, it } from 'vitest';
import { advanceTo, heldGround, initialState, newGame } from './engine';
import { acted } from './cadence.test-helper';

const MIN = 60_000;
const fresh = () => acted(advanceTo(newGame(initialState(5)), 0), { type: 'seeOpening', at: 0 });
const begin = { type: 'beginFocus', planet: 'Sun', habit: null, minutes: 25, at: 0 } as const;

describe('a new game’s first hive (#668)', () => {
  it('begins with an Armoury and a Lodge, and the honey for three things more, and nothing else changed', () => {
    const s = newGame(initialState(5));
    expect([s.buildings.armoury.level, s.buildings.lodge.level, s.buildings.heart.level, s.buildings.nursery.level]).toEqual([1, 1, 0, 0]);
    expect(s.honey.toNumber()).toBe(720);
    expect({ ...s, honey: null, buildings: null }).toEqual({ ...initialState(5), honey: null, buildings: null });
  });

  it('is only the first shell’s', () => {
    const s = initialState(5, 'lilith');
    expect(newGame(s)).toBe(s);
  });

  it('takes ground in a first session begun with nothing bought, as its card says; without them it takes none', () => {
    const after = (s: ReturnType<typeof fresh>) => heldGround(advanceTo(acted(s, begin), 25 * MIN));
    expect(after(fresh())).toBe(7);
    expect(after(acted(advanceTo(initialState(5), 0), { type: 'seeOpening', at: 0 }))).toBe(4);
  });

  it('has honey for the Heart, the Nursery and a second level of any building, and takes ground whatever is bought', () => {
    for (const second of ['heart', 'nursery', 'lodge', 'armoury'] as const) {
      const s = acted(fresh(), ...(['heart', 'nursery', second] as const).map((building) => ({ type: 'raise' as const, building, at: 0 })));
      expect([s.honey.toNumber(), s.buildings[second].level]).toEqual([60, 2]);
      expect(heldGround(advanceTo(acted(s, begin), 25 * MIN))).toBeGreaterThanOrEqual(7);
    }
  });
});
