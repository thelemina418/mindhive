import { describe, expect, it } from 'vitest';
import { advance, advanceTo, allowance, apply, carriedReadout, cellHoneyRate, CONCEPTS, deploySite, grantName, grimoireEntries, honeyRate, kindsHeld, permits, planetReadout, TUNING, type BuildingKind, type GameState } from './engine';
import { acted, habited } from './cadence.test-helper';
import { crafted } from './ground.test-helper';
import { planned } from './plan-edits.test-helper';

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

/**
 * `ground` with ♀ past level 2, planned with `kinds` and played in focus
 * until its `n`th building stands: the state a tenth of a second before it
 * deployed and the state it deployed in, the hive otherwise alike.
 */
function deploying(ground: GameState, kinds: readonly BuildingKind[], n = 1): { before: GameState; after: GameState } {
  let s = acted(planned(venus(VENUS_2, advanceTo(ground, 0)), kinds), { type: 'beginFocus', habit: null, minutes: 120, at: 0 });
  const standing = (g: GameState) => Object.keys(g.buildings).length >= n;
  let t = 0;
  while (!standing(advanceTo(s, t + 5000))) s = advanceTo(s, (t += 5000));
  for (;;) {
    const next = advanceTo(s, (t += 100));
    if (standing(next)) return { before: s, after: next };
    s = next;
  }
}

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
    const { after } = deploying(crafted({ ...more, '1,-1': { yield: 4 }, '0,1': { yield: 4 } }, 100), ['nectary']);
    expect(after.buildings).toEqual({ '1,0': 'nectary' });
    expect(['2,-1', '1,1']).toContain(deploySite(after, 'nectary'));
  });
});

/** Deposits ×4 at 1,-1 and ×8 at 0,1, a brood of 100: the nectary's site is 1,0, beside both. */
const ground = (): GameState => crafted({ '1,-1': { yield: 4 }, '0,1': { yield: 8 } }, 100);

describe('a nectary at work (spec 07, The kinds)', () => {
  it('makes each held deposit beside it give ×1.5 honey, and no other cell', () => {
    const { before, after } = deploying(ground(), ['nectary']);
    expect(after.buildings).toEqual({ '1,0': 'nectary' });
    expect(cellHoneyRate(after, '1,-1').toNumber()).toBeCloseTo(cellHoneyRate(before, '1,-1').toNumber() * 1.5);
    expect(cellHoneyRate(after, '0,1').toNumber()).toBeCloseTo(cellHoneyRate(before, '0,1').toNumber() * 1.5);
    expect(cellHoneyRate(after, '0,0').toNumber()).toBeCloseTo(cellHoneyRate(before, '0,0').toNumber());
    expect(honeyRate(after).toNumber()).toBeGreaterThan(honeyRate(before).toNumber());
  });

  it('multiplies with a comb’s on the deposit', () => {
    const { before, after } = deploying(ground(), ['comb', 'nectary'], 2);
    expect(after.buildings).toEqual({ '0,1': 'comb', '1,0': 'nectary' });
    expect(cellHoneyRate(after, '0,1').toNumber()).toBeCloseTo(cellHoneyRate(before, '0,1').toNumber() * 1.5);
  });

  it('nectaries beside one deposit don’t stack', () => {
    // 0,1 is the one deposit: 1,0 and 1,1 are beside it, and no other free held cell is.
    const { before, after } = deploying(crafted({ ...more, '0,1': { yield: 8 } }, 100), ['nectary'], 2);
    expect(Object.keys(after.buildings).sort()).toEqual(['1,0', '1,1']);
    expect(cellHoneyRate(after, '0,1').toNumber()).toBeCloseTo(cellHoneyRate(before, '0,1').toNumber());
  });

  it('honey rises faster in play with one standing', () => {
    const { before, after } = deploying(ground(), ['nectary']);
    const gained = (g: GameState) => advance(g, 60, 'focus').honey.toNumber() - g.honey.toNumber();
    expect(gained(after)).toBeGreaterThan(gained(before));
  });
});

describe('a nectary deployed (spec 07, The kinds)', () => {
  it('costs its honey and 1 point of the allowance', () => {
    const { before, after } = deploying(ground(), ['nectary']);
    expect(after.buildings).toEqual({ '1,0': 'nectary' });
    // A tenth of a second's harvest is under 2 honey.
    expect(after.honey.toNumber()).toBeLessThan(before.honey.toNumber() - TUNING.nectary.price + 2);
    expect(allowance(after)).toEqual({ used: 1, total: 3 });
    expect(after.hive.deployed).toEqual({ comb: 0, fort: 0, spur: 0, nectary: 1 });
  });
});
