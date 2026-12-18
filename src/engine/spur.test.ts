import { describe, expect, it } from 'vitest';
import { advance, allowance, apply, carriedReadout, CONCEPTS, grantName, grimoireEntries, kindsHeld, permits, planetReadout, strikes, TUNING, type GameState } from './engine';
import { acted, habited } from './cadence.test-helper';
import { crafted } from './ground.test-helper';
import { placed } from './saved.test-helper';
import { D } from './num';

/** ♂'s level 1, where it grants the spur: half an hour. */
const MARS_1 = 0.5 * 3600;

/** `state` with ♂ credited `seconds`: hours play could reach, spread to keep the test fast. */
const mars = (seconds: number, state: GameState = habited()): GameState => ({ ...state, planetTime: { ...state.planetTime, Mars: seconds } });

describe('the spur granted (spec 07, The options)', () => {
  it('is ♂’s level 1 option, named by its kind', () => {
    expect(TUNING.options).toContainEqual({ planet: 'Mars', level: 1, grant: { type: 'kind', kind: 'spur' } });
    expect(grantName({ type: 'kind', kind: 'spur' })).toBe('spur');
    expect(planetReadout(mars(MARS_1)).find((p) => p.planet === 'Mars')!.granted).toEqual([{ type: 'kind', kind: 'spur' }]);
  });

  it('the carried plate names it on ♂’s line, in Tree order', () => {
    expect(carriedReadout(mars(MARS_1, { ...habited(), planetTime: { Sun: 5.5 * 3600 } }))).toEqual(['♂ Mars · level 1 · spur', '☉ Sun · level 3 · allowance +1']);
  });

  it('is held from ♂’s level 1, beside comb and fort', () => {
    expect(kindsHeld(mars(MARS_1 - 1))).toEqual(['comb', 'fort']);
    expect(kindsHeld(mars(MARS_1))).toEqual(['comb', 'fort', 'spur']);
  });

  it('the Grimoire lists its entry, after Fort, from the level that grants it', () => {
    const listed = (s: GameState) => grimoireEntries(s).map((e) => e.concept);
    expect(listed(mars(MARS_1 - 1))).not.toContain('Spur');
    expect(listed(mars(MARS_1))).toContain('Spur');
    expect(CONCEPTS.indexOf('Spur')).toBe(CONCEPTS.indexOf('Fort') + 1);
  });

  it('placement refuses it before the level and takes it in tending after', () => {
    const before = mars(MARS_1 - 1);
    expect(permits(before, { type: 'place', kind: 'spur', cell: '0,1' })).toEqual({ refused: true });
    expect(apply(before, { type: 'place', kind: 'spur', cell: '0,1', at: 0 })).toBe(before);
    const after = acted(mars(MARS_1), { type: 'place', kind: 'spur', cell: '0,1', at: 0 });
    expect(after.sites).toEqual({ '0,1': 'spur' });
  });
});

describe('a spur at work (spec 07, The kinds)', () => {
  /** Propylaia with 400 bees, none kept, the cap off: 160 soldiers, every edge of her front full. */
  const ground = (): GameState => acted(crafted({}, 400, 'propylaia'), { type: 'setCapped', capped: false, at: 0 });

  it('multiplies the soldiers’ strike on the shell cells beside it ×1.5, and no other', () => {
    // 0,2 and 1,1 are beside 0,1; the rest are not. 4 soldiers across each edge at warmth 0.7: 2.8 an edge, 1,1 and
    // 2,-1 with two edges, the rest with one.
    const spurred = strikes({ ...ground(), buildings: { '0,1': 'spur' } });
    const want = { '1,1': 5.6 * 1.5, '0,2': 2.8 * 1.5, '2,-1': 5.6, '2,-2': 2.8, '2,0': 2.8 };
    for (const [key, strike] of Object.entries(want)) expect(spurred[key], key).toBeCloseTo(strike, 9);
    expect(Object.keys(spurred).sort()).toEqual(Object.keys(want).sort());
  });

  it('changes no hold, so the same cells are struck', () => {
    expect(Object.keys(strikes({ ...ground(), buildings: { '0,1': 'spur' } }))).toEqual(Object.keys(strikes(ground())));
  });

  it('the cells beside it fall sooner than without it', () => {
    // The seconds until 0,2, struck first and beside the spur on 0,1, is the hive's.
    const fallsAt = (s: GameState): number => {
      let t = 0;
      while (s.map.cells['0,2']!.side === 'shell' && t < 3600) [s, t] = [advance(s, 1, 'focus'), t + 1];
      expect(s.map.cells['0,2']!.side).toBe('hive');
      return t;
    };
    const spurred = { ...ground(), buildings: { '0,1': 'spur' as const } };
    expect(fallsAt(spurred)).toBeLessThan(fallsAt(ground()));
  });
});

describe('a spur deployed (spec 07, The kinds)', () => {
  it('costs its honey and 2 points of the allowance', () => {
    const s = placed(mars(MARS_1, crafted({}, 100)), [['spur', '0,1']]);
    const after = advance({ ...s, honey: D(1000) }, 1, 'focus');
    expect(after.buildings).toEqual({ '0,1': 'spur' });
    // 1 000 − 400, and a second's harvest: the 4 held cells have room for 16 of the 60 workers, each making 0.1/s.
    expect(after.honey.toNumber()).toBeCloseTo(1000 - TUNING.spur.price + 16 * 0.1, 9);
    expect(allowance(after)).toEqual({ used: 2, total: 3 });
    expect(after.hive.deployed).toEqual({ comb: 0, fort: 0, spur: 1, nectary: 0 });
  });
});
