import { describe, expect, it } from 'vitest';
import { advance, allowance, apply, carriedReadout, cellHoneyRate, CONCEPTS, deploySite, grantName, grimoireEntries, honeyRate, kindsHeld, permits, planetReadout, TUNING, type GameState } from './engine';
import { acted, habited } from './cadence.test-helper';
import { crafted } from './ground.test-helper';
import { planned } from './plan-edits.test-helper';
import { D } from './num';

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

  it('is held from ♀’s level 2, after the spur in the plan panel’s order', () => {
    expect(kindsHeld(venus(VENUS_2 - 1))).toEqual(['comb', 'fort']);
    expect(kindsHeld(venus(VENUS_2))).toEqual(['comb', 'fort', 'nectary']);
    expect(kindsHeld({ ...venus(VENUS_2), planetTime: { Venus: VENUS_2, Mars: 1800 } })).toEqual(['comb', 'fort', 'spur', 'nectary']);
  });

  it('the Grimoire lists its entry, after Spur, from the level that grants it', () => {
    const listed = (s: GameState) => grimoireEntries(s).map((e) => e.concept);
    expect(listed(venus(VENUS_2 - 1))).not.toContain('Nectary');
    expect(listed(venus(VENUS_2))).toContain('Nectary');
    expect(CONCEPTS.indexOf('Nectary')).toBe(CONCEPTS.indexOf('Spur') + 1);
  });

  it('the build plan refuses it before the level and takes it in tending after', () => {
    const before = venus(VENUS_2 - 1);
    expect(permits(before, { type: 'addToPlan', kind: 'nectary' })).toEqual({ refused: true });
    expect(apply(before, { type: 'addToPlan', kind: 'nectary', at: 0 })).toBe(before);
    const after = acted(venus(VENUS_2), { type: 'addToPlan', kind: 'nectary', at: 0 });
    expect(after.buildPlan.kinds).toEqual(['comb', 'fort', 'comb', 'nectary']);
  });
});

/*
 * The new hive holds 0,0 (its heart), 1,-1, 1,0 and 0,1. Each ground below
 * hands it 2,-1 and 1,1 too: 2,-1 is beside 1,-1 and 1,0; 1,1 beside 1,0
 * and 0,1; 1,0 beside 1,-1 and 0,1.
 */
const more = { '2,-1': { side: 'hive' as const }, '1,1': { side: 'hive' as const } };

describe('where a nectary deploys (spec 07, The kinds)', () => {
  it('takes the free held cell beside the most held deposits, never a deposit', () => {
    // 1,0 is beside both deposits; 2,-1 and 1,1 beside one each.
    const s = crafted({ ...more, '1,-1': { yield: 4 }, '0,1': { yield: 4 } });
    expect(deploySite(s, 'nectary')).toBe('1,0');
  });

  it('ties go to the richest deposits beside it', () => {
    // 1,0 is a deposit itself. 2,-1 is beside 1,-1 (×4) and 1,0 (×4); 1,1 beside 1,0 (×4) and 0,1 (×8).
    const s = crafted({ ...more, '1,-1': { yield: 4 }, '1,0': { yield: 4 }, '0,1': { yield: 8 } });
    expect(deploySite(s, 'nectary')).toBe('1,1');
  });

  it('a deposit taken by the comb’s rule is never its site, and a cell beside no held deposit never is', () => {
    const s = crafted({ ...more, '0,1': { yield: 8 } });
    expect(deploySite(s, 'comb')).toBe('0,1');
    expect(['1,0', '1,1']).toContain(deploySite(s, 'nectary'));
    expect(deploySite(crafted(more), 'nectary')).toBeNull();
  });

  it('a second nectary takes the next best cell', () => {
    const s = crafted({ ...more, '1,-1': { yield: 4 }, '0,1': { yield: 4 } });
    expect(['2,-1', '1,1']).toContain(deploySite({ ...s, buildings: { '1,0': 'nectary' } }, 'nectary'));
  });
});

describe('a nectary at work (spec 07, The kinds)', () => {
  const ground = (): GameState => crafted({ '1,-1': { yield: 4 }, '0,1': { yield: 8 } }, 100);

  it('makes each held deposit beside it give ×1.5 honey, and no other cell', () => {
    const s = ground();
    const n = { ...s, buildings: { '1,0': 'nectary' as const } };
    expect(cellHoneyRate(n, '1,-1').toNumber()).toBeCloseTo(cellHoneyRate(s, '1,-1').toNumber() * 1.5);
    expect(cellHoneyRate(n, '0,1').toNumber()).toBeCloseTo(cellHoneyRate(s, '0,1').toNumber() * 1.5);
    expect(cellHoneyRate(n, '0,0').toNumber()).toBeCloseTo(cellHoneyRate(s, '0,0').toNumber());
    expect(honeyRate(n).toNumber()).toBeGreaterThan(honeyRate(s).toNumber());
  });

  it('multiplies with a comb’s on the deposit', () => {
    const comb = { ...ground(), buildings: { '0,1': 'comb' as const } };
    const both = { ...ground(), buildings: { '0,1': 'comb' as const, '1,0': 'nectary' as const } };
    expect(cellHoneyRate(both, '0,1').toNumber()).toBeCloseTo(cellHoneyRate(comb, '0,1').toNumber() * 1.5);
  });

  it('nectaries beside one deposit don’t stack', () => {
    // 1,0 and 1,1 are both beside 0,1.
    const one = { ...ground(), buildings: { '1,0': 'nectary' as const } };
    const two = { ...crafted({ ...more, '1,-1': { yield: 4 }, '0,1': { yield: 8 } }, 100), buildings: { '1,0': 'nectary' as const, '1,1': 'nectary' as const } };
    expect(cellHoneyRate(two, '0,1').toNumber()).toBeCloseTo(cellHoneyRate(one, '0,1').toNumber());
  });

  it('honey rises faster in play with one standing', () => {
    const s = ground();
    const gained = (g: GameState) => advance(g, 60, 'focus').honey.toNumber() - g.honey.toNumber();
    expect(gained({ ...s, buildings: { '1,0': 'nectary' } })).toBeGreaterThan(gained(s));
  });
});

describe('a nectary deployed (spec 07, The kinds)', () => {
  it('costs its honey and 1 point of the allowance', () => {
    const s = planned(venus(VENUS_2, crafted({ '1,-1': { yield: 4 }, '0,1': { yield: 8 } }, 100)), ['nectary']);
    const after = advance({ ...s, honey: D(1000) }, 1, 'focus');
    expect(after.buildings).toEqual({ '1,0': 'nectary' });
    // A second's harvest on the deposits is under 5 honey.
    expect(after.honey.toNumber()).toBeLessThan(1000 - TUNING.nectary.price + 5);
    expect(allowance(after)).toEqual({ used: 1, total: 3 });
    expect(after.hive.deployed).toEqual({ comb: 0, fort: 0, spur: 0, nectary: 1 });
  });
});
