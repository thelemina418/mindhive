import { describe, expect, it } from 'vitest';
import { advance, advanceTo, allowance, apply, carriedReadout, cellHoneyRate, CONCEPTS, grantName, grimoireEntries, honeyRate, initialState, kindsHeld, permits, planetReadout, TUNING, type BuildingKind, type GameState } from './engine';
import { acted, habited } from './cadence.test-helper';
import { crafted } from './ground.test-helper';
import { placed } from './saved.test-helper';

/** ♀'s level 2, where it grants the nectary: an hour and a half. */
const VENUS_2 = 1.5 * 3600;

/** `state` with ♀ credited `seconds`: hours play could reach, spread to keep the test fast. */
const venus = (seconds: number, state: GameState = habited()): GameState => ({ ...state, planetTime: { ...state.planetTime, Venus: seconds } });

describe('the nectary granted (spec 07, The options)', () => {
  it('is ♀’s level 2 option, named by its kind', () => {
    expect(TUNING.options).toContainEqual({ planet: 'Venus', level: 2, grant: { type: 'kind', kind: 'nectary' } });
    expect(grantName({ type: 'kind', kind: 'nectary' })).toBe('nectary');
    expect(planetReadout(venus(VENUS_2)).find((p) => p.planet === 'Venus')!.granted).toEqual([{ type: 'kind', kind: 'nectary' }]);
  });

  it('the carried plate names it on ♀’s line', () => {
    expect(carriedReadout(venus(VENUS_2))).toEqual(['♀ Venus · level 2 · nectary']);
  });

  it('is held from ♀’s level 2, after Lilith’s chandlery in the buildings panel’s order', () => {
    expect(kindsHeld(venus(VENUS_2 - 1))).toEqual(['nursery', 'lodge', 'armoury', 'chandlery']);
    expect(kindsHeld(venus(VENUS_2))).toEqual(['nursery', 'lodge', 'armoury', 'chandlery', 'nectary']);
    // Propylaia sends no husks, so holds no chandlery (spec 04, Not settled: Disclosure).
    expect(kindsHeld(venus(VENUS_2, initialState(0)))).toEqual(['nursery', 'lodge', 'armoury', 'nectary']);
  });

  it('the Grimoire lists its entry, after Comb, from the level that grants it', () => {
    const listed = (s: GameState) => grimoireEntries(s).map((e) => e.concept);
    expect(listed(venus(VENUS_2 - 1))).not.toContain('Nectary');
    expect(listed(venus(VENUS_2))).toContain('Nectary');
    expect(CONCEPTS.indexOf('Nectary')).toBe(CONCEPTS.indexOf('Comb') + 1);
  });

  it('placement refuses it before the level and takes it in tending after, never on a deposit', () => {
    const before = venus(VENUS_2 - 1);
    expect(permits(before, { type: 'place', kind: 'nectary', cell: '1,0' })).toEqual({ refused: true });
    expect(apply(before, { type: 'place', kind: 'nectary', cell: '1,0', at: 0 })).toBe(before);
    // On a new game's first point it stands at once.
    const after = acted(venus(VENUS_2), { type: 'place', kind: 'nectary', cell: '1,0', at: 0 });
    expect(after.buildings).toEqual({ '1,0': 'nectary' });
    expect(permits(venus(VENUS_2, crafted({ '1,0': { yield: 4 } })), { type: 'place', kind: 'nectary', cell: '1,0' })).toEqual({ refused: true });
  });
});

/*
 * The new hive holds 0,0 (its heart), 1,-1, 1,0 and 0,1. Each ground below
 * hands it 2,-1 and 1,1 too: 2,-1 is beside 1,-1 and 1,0; 1,1 beside 1,0
 * and 0,1; 1,0 beside 1,-1 and 0,1.
 */
const more = { '2,-1': { side: 'hive' as const }, '1,1': { side: 'hive' as const } };

/** ☉'s level 3, where it grants a point of the allowance: five and a half hours. */
const SUN_3 = 5.5 * 3600;

/** `ground` with ♀ past level 2 and ☉ at level 3 (two points), before and after `places` are placed, standing at once. */
function standing(ground: GameState, places: readonly (readonly [BuildingKind, string])[]): { before: GameState; after: GameState } {
  const before = advanceTo({ ...ground, planetTime: { Venus: VENUS_2, Sun: SUN_3 } }, 0);
  return { before, after: placed(before, places) };
}

/** Deposits ×4 at 1,-1 and ×8 at 0,1, a brood of 100: the nectary's cell is 1,0, beside both. */
const ground = (): GameState => crafted({ '1,-1': { yield: 4 }, '0,1': { yield: 8 } }, 100);

describe('a nectary at work (spec 07, The kinds)', () => {
  it('makes each held deposit beside it give ×1.5 honey, and no other cell', () => {
    const { before, after } = standing(ground(), [['nectary', '1,0']]);
    expect(cellHoneyRate(after, '1,-1').toNumber()).toBeCloseTo(cellHoneyRate(before, '1,-1').toNumber() * 1.5);
    expect(cellHoneyRate(after, '0,1').toNumber()).toBeCloseTo(cellHoneyRate(before, '0,1').toNumber() * 1.5);
    expect(cellHoneyRate(after, '0,0').toNumber()).toBeCloseTo(cellHoneyRate(before, '0,0').toNumber());
    expect(honeyRate(after).toNumber()).toBeGreaterThan(honeyRate(before).toNumber());
  });

  it('multiplies with the deposit’s comb (spec 04, Combs and propolis)', () => {
    const { before } = standing(ground(), []);
    const comb = acted(before, { type: 'raiseComb', cell: '0,1', at: 0 });
    const both = placed(comb, [['nectary', '1,0']]);
    expect(cellHoneyRate(both, '0,1').toNumber()).toBeCloseTo(cellHoneyRate(comb, '0,1').toNumber() * 1.5);
    expect(cellHoneyRate(comb, '0,1').toNumber()).toBeGreaterThan(cellHoneyRate(before, '0,1').toNumber());
  });

  it('nectaries beside one deposit don’t stack', () => {
    // 0,1 is the one deposit: 1,0 and 1,1 are beside it.
    const { before, after } = standing(crafted({ ...more, '0,1': { yield: 8 } }, 100), [['nectary', '1,0']]);
    const two = placed(after, [['nectary', '1,1']]);
    expect(cellHoneyRate(two, '0,1').toNumber()).toBeCloseTo(cellHoneyRate(after, '0,1').toNumber());
    expect(cellHoneyRate(after, '0,1').toNumber()).toBeCloseTo(cellHoneyRate(before, '0,1').toNumber() * 1.5);
  });

  it('honey rises faster in play with one standing', () => {
    const { before, after } = standing(ground(), [['nectary', '1,0']]);
    const gained = (g: GameState) => advance(g, 60, 'focus').honey.toNumber() - g.honey.toNumber();
    expect(gained(after)).toBeGreaterThan(gained(before));
  });

  it('costs 1 point of the allowance and no honey', () => {
    const { before, after } = standing(ground(), [['nectary', '1,0']]);
    expect(after.honey.eq(before.honey)).toBe(true);
    expect(allowance(after)).toEqual({ used: 1, total: 2 });
  });
});
