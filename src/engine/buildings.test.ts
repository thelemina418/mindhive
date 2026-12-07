import { describe, expect, it } from 'vitest';
import { advance, advanceTo, allowance, cellHoneyRate, deploySite, fullShellHold, HEART, neighbours, posts, showsBuildPlan, type BuildingKind, type GameState } from './engine';
import { D } from './num';
import { acted, focusing, habited } from './cadence.test-helper';
import { crafted, LILITH } from './ground.test-helper';
import { focusingPlanned, planned, saved } from './plan-edits.test-helper';

const MIN = 60_000;
const HOUR = 3600;

/** The cells a building stands on, by kind. */
const standing = (s: GameState, kind: BuildingKind): string[] =>
  Object.entries(s.buildings)
    .filter(([, k]) => k === kind)
    .map(([key]) => key)
    .sort();


describe('deployment (spec 04, The build plan and deployment)', () => {
  it('deploys a fresh game’s first comb and fort within its first 50-minute session', () => {
    const s = advanceTo(focusing(50), 50 * MIN);
    expect(standing(s, 'comb')).toHaveLength(1);
    expect(standing(s, 'fort')).toHaveLength(1);
    expect(s.hive.deployed).toEqual({ comb: 1, fort: 1, spur: 0, nectary: 0 });
    expect(s.buildPlan).toEqual({ kinds: ['comb', 'fort', 'comb'], next: 2 });
  });

  it('waits on honey: nothing deploys before the comb’s 150 can be paid', () => {
    // About 0.5 honey/s from the start: 150 takes about four minutes, 123 made by three and a half.
    const s = advanceTo(focusing(50), 3.5 * MIN);
    expect(s.buildings).toEqual({});
    expect(s.buildPlan.next).toBe(0);
    expect(s.honey.toNumber()).toBeGreaterThan(100);
  });

  it('waits on points, never skipping the kind it waits on', () => {
    // The comb and the fort spend the allowance's 3, so the plan's third kind waits however much honey piles up.
    const s = advance(focusing(180), 3 * HOUR, 'focus');
    expect(s.hive.deployed).toEqual({ comb: 1, fort: 1, spur: 0, nectary: 0 });
    expect(s.buildPlan.next).toBe(2);
    expect(allowance(s)).toEqual({ used: 3, total: 3 });
    expect(s.honey.toNumber()).toBeGreaterThan(1000);
  });

  it('cycles the plan and waits on points once the allowance is spent', () => {
    // Combs cost a point each of the allowance's 3: the fourth waits on points.
    const s = advance(focusingPlanned(habited(), ['comb', 'comb'], 180), 3 * HOUR, 'focus');
    expect(s.hive.deployed).toEqual({ comb: 3, fort: 0, spur: 0, nectary: 0 });
    expect(standing(s, 'comb')).toHaveLength(3);
    expect(s.buildPlan.next).toBe(1);
    expect(allowance(s)).toEqual({ used: 3, total: 3 });
    expect(s.honey.toNumber()).toBeGreaterThan(450);
  });

  it('pays the honey and deploys at most one a step', () => {
    // `saved()`'s 12,750 honey pays for all three combs at once; a second makes under 10 honey.
    const rich = acted(planned(saved(), ['comb', 'comb', 'comb'], 50 * MIN), { type: 'beginFocus', habit: 'h1', minutes: 50, at: 50 * MIN });
    const one = advance(rich, 1, 'focus');
    expect(one.hive.deployed.comb).toBe(1);
    expect(one.honey.toNumber()).toBeLessThan(rich.honey.toNumber() - 150 + 10);
    expect(advance(one, 2, 'focus').hive.deployed.comb).toBe(3);
  });

  it('never deploys on the Heart', () => {
    // The hive holds the Heart alone.
    const shell = Object.fromEntries(neighbours(LILITH, HEART).map((k) => [k, { side: 'shell' as const, hold: fullShellHold(LILITH, k) }]));
    const s = { ...planned(crafted(shell), ['comb']), honey: D(1000) };
    expect(deploySite(s, 'comb')).toBeNull();
    const after = advance(s, 5, 'focus');
    expect(after.buildings).toEqual({});
    expect(after.buildPlan.next).toBe(0);
  });

  it('deploys one fort of a plan of two, the second waiting on points', () => {
    const s = advance(focusingPlanned(habited(), ['fort', 'fort'], 180), 3 * HOUR, 'focus');
    expect(standing(s, 'fort')).toHaveLength(1);
    expect(s.buildPlan.next).toBe(1);
  });

  it('plays an empty plan on bees alone', () => {
    const s = advance(focusingPlanned(habited(), [], 180), 3 * HOUR, 'focus');
    expect(s.buildings).toEqual({});
    expect(s.hive.deployed).toEqual({ comb: 0, fort: 0, spur: 0, nectary: 0 });
    expect(s.hive.cellsTaken).toBeGreaterThan(0);
    expect(s.honey.toNumber()).toBeGreaterThan(1000);
  });

  it('gives the same state for many small advances as for one large one across a deployment', () => {
    const one = advance(focusing(180), HOUR / 2, 'focus');
    let many = focusing(180);
    for (let t = 0; t < HOUR / 2; t += 0.7) many = advance(many, Math.min(0.7, HOUR / 2 - t), 'focus');
    expect(one.hive.deployed.comb).toBe(1);
    expect(many.buildings).toEqual(one.buildings);
    expect(many.buildPlan).toEqual(one.buildPlan);
    expect(many.hive).toEqual(one.hive);
    expect(many.honey.eq(one.honey)).toBe(true);
  });

  it('leaves buildings, the plan’s progress, honey and the brood as they were in tending', () => {
    const ended = acted(advanceTo(focusing(50), 50 * MIN), { type: 'endFocus', at: 50 * MIN }, { type: 'dismiss', at: 50 * MIN });
    expect(ended.hive.deployed.comb).toBe(1);
    expect(advance(ended, HOUR, 'tending')).toBe(ended);
  });
});

describe('where a comb deploys (spec 04, deploySite)', () => {
  it('takes the richest free held cell', () => {
    const s = crafted({ '1,0': { yield: 4 }, '0,1': { yield: 8 }, '1,-1': { yield: 4 } });
    expect(deploySite(s, 'comb')).toBe('0,1');
    // Once a comb stands there, the next richest; ties by key.
    expect(deploySite({ ...s, buildings: { '0,1': 'comb' } }, 'comb')).toBe('1,-1');
  });

  it('breaks ties toward the rally marker, then by key', () => {
    const s = crafted({ '1,0': { yield: 4 }, '1,-1': { yield: 4 } });
    expect(deploySite(s, 'comb')).toBe('1,-1');
    expect(deploySite(acted(s, { type: 'setRally', rally: '3,0', at: 0 }), 'comb')).toBe('1,0');
    // Plain ground when no deposit is free.
    expect(deploySite({ ...s, buildings: { '1,0': 'comb', '1,-1': 'comb' } }, 'comb')).toBe('0,1');
  });
});

describe('a comb at work (spec 04, Buildings)', () => {
  it('takes 6 workers at ×3 its yield', () => {
    const s = { ...crafted({ '1,0': { yield: 4 } }, 400), buildings: { '1,0': 'comb' as const } };
    expect(posts(s)['1,0']?.workers).toBe(6);
    // 6 workers × ×4 × 3 × 0.03 honey/s.
    expect(cellHoneyRate(s, '1,0').toNumber()).toBeCloseTo(2.16, 6);
    // Its workers post there first, worth 12 to the plain cells' 1.
    const plain = crafted({ '1,0': { yield: 4 } }, 400);
    expect(posts(plain)['1,0']?.workers).toBe(4);
  });
});

describe('the build plan’s disclosure (spec 04, Settled)', () => {
  it('shows once honey reaches the comb’s price, and stays once a building has deployed', () => {
    // On an emptied plan, nothing deploys: 123 honey at 3.5 minutes, 174 at 4.5.
    const empty = focusingPlanned(habited(), [], 50);
    expect(showsBuildPlan(advanceTo(empty, 3.5 * MIN))).toBe(false);
    expect(showsBuildPlan(advanceTo(empty, 4.5 * MIN))).toBe(true);
    // A fresh plan's comb deploys at about 4 minutes, leaving 36 honey at 4.5, short of its price.
    const deployed = advanceTo(focusing(50), 4.5 * MIN);
    expect(deployed.honey.toNumber()).toBeLessThan(150);
    expect(showsBuildPlan(deployed)).toBe(true);
  });
});
