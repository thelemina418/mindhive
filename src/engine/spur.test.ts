import { describe, expect, it } from 'vitest';
import { advance, allowance, apply, carriedReadout, CONCEPTS, deploySite, grantName, grimoireEntries, kindsHeld, permits, planetReadout, strikes, TUNING, type GameState } from './engine';
import { acted, habited } from './cadence.test-helper';
import { crafted } from './ground.test-helper';
import { planned } from './plan-edits.test-helper';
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

  it('the build plan refuses it before the level and takes it in tending after', () => {
    const before = mars(MARS_1 - 1);
    expect(permits(before, { type: 'addToPlan', kind: 'spur' })).toEqual({ refused: true });
    expect(apply(before, { type: 'addToPlan', kind: 'spur', at: 0 })).toBe(before);
    const after = acted(mars(MARS_1), { type: 'addToPlan', kind: 'spur', at: 0 });
    expect(after.buildPlan.kinds).toEqual(['comb', 'fort', 'comb', 'spur']);
  });
});

describe('where a spur deploys (spec 07, The kinds)', () => {
  // 100 bees, 35 soldiers, the push wide: the strike falls on -1,2 first (21/s), then 0,2 and 1,-2.
  // The hive holds 2,0 too, the hardest pressed (a fort's), and 1,0 is a ×8 deposit (a comb's).
  const ground = (): GameState => crafted({ '2,0': { side: 'hive', hold: D(100) }, '1,0': { yield: 8 } }, 100);

  it('takes the free held front cell beside the shell cell struck first', () => {
    expect(Object.keys(strikes(ground()))[0]).toBe('-1,2');
    expect(deploySite(ground(), 'spur')).toBe('0,1');
  });

  it('stands apart from the cells comb’s and fort’s rules choose', () => {
    expect(deploySite(ground(), 'comb')).toBe('1,0');
    expect(deploySite(ground(), 'fort')).toBe('2,0');
  });

  it('follows the rally marker’s pull on the strike', () => {
    // A marker at 2,-2 pulls the strike onto it first: beside it the hive holds only 1,-1.
    const s = acted(ground(), { type: 'setRally', rally: '2,-2', at: 0 });
    expect(Object.keys(strikes(s))[0]).toBe('2,-2');
    expect(deploySite(s, 'spur')).toBe('1,-1');
  });

  it('a second spur goes beside the first-struck cell no spur faces yet', () => {
    // 0,1 faces -1,2 (and 0,2): the next struck, 1,-2, is faced from 1,-1.
    expect(deploySite({ ...ground(), buildings: { '0,1': 'spur' } }, 'spur')).toBe('1,-1');
  });
});

describe('a spur at work (spec 07, The kinds)', () => {
  const ground = (): GameState => crafted({}, 100);

  it('multiplies the soldiers’ strike on the shell cells beside it ×1.5, and no other', () => {
    // -1,2 and 0,2 are beside 0,1; 1,-2 is not.
    expect(strikes({ ...ground(), buildings: { '0,1': 'spur' } })).toEqual({ '-1,2': 21 * 1.5, '0,2': 8.75 * 1.5, '1,-2': 5.25 });
  });

  it('changes no hold, so the judge strikes the same cells', () => {
    expect(Object.keys(strikes({ ...ground(), buildings: { '0,1': 'spur' } }))).toEqual(Object.keys(strikes(ground())));
  });

  it('the cells beside it fall sooner than without it', () => {
    // The seconds until -1,2, struck first and beside the spur on 0,1, is the hive's.
    const fallsAt = (s: GameState): number => {
      let t = 0;
      while (s.map.cells['-1,2']!.side === 'shell') [s, t] = [advance(s, 1, 'focus'), t + 1];
      return t;
    };
    const spurred = { ...ground(), buildings: { '0,1': 'spur' as const } };
    expect(fallsAt(spurred)).toBeLessThan(fallsAt(ground()));
  });
});

describe('a spur deployed (spec 07, The kinds)', () => {
  it('costs its honey and 2 points of the allowance', () => {
    const s = planned(mars(MARS_1, crafted({}, 100)), ['spur']);
    const after = advance({ ...s, honey: D(1000) }, 1, 'focus');
    expect(after.buildings).toEqual({ '0,1': 'spur' });
    expect(after.honey.toNumber()).toBeLessThan(1000 - TUNING.spur.price + 1);
    expect(allowance(after)).toEqual({ used: 2, total: 3 });
    expect(after.hive.deployed).toEqual({ comb: 0, fort: 0, spur: 1, nectary: 0 });
  });
});
