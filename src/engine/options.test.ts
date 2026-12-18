import { describe, expect, it } from 'vitest';
import { advance, advanceTo, allowance, apply, initialState, optionsHeld, planetLevel, planetReadout, buildingsReadout, showsPlanets, type GameState } from './engine';
import { alsoHeld, lastCell } from './ground.test-helper';
import { acted, habited } from './cadence.test-helper';
import { FOUR_COMBS, placed } from './saved.test-helper';

/** A new game with `planetTime` already credited: hours play could reach, spread to keep the test fast. */
const withTime = (planetTime: GameState['planetTime'], state: GameState = initialState()): GameState => ({ ...state, planetTime });

/** ☉'s level 3, where it grants its first allowance point: 5.5 hours. */
const SUN_3 = 5.5 * 3600;

describe('options held (spec 07, Settled)', () => {
  it('a new game holds none', () => {
    expect(optionsHeld(initialState())).toEqual({ kinds: [], allowance: 0 });
  });

  it('holds the building kinds and the allowance points the levels have reached, ♃’s level 3 among them', () => {
    // ♂ 1 grants the spur, ♀ 2 the nectary, ♃ 3 and ☉ 3 an allowance point each: 2.
    expect(optionsHeld(withTime({ Mars: 0.5 * 3600, Venus: 1.5 * 3600, Jupiter: 3 * 3600, Sun: SUN_3 }))).toEqual({ kinds: ['spur', 'nectary'], allowance: 2 });
    expect(optionsHeld(withTime({ Jupiter: 3 * 3600 })).allowance).toBe(1);
    expect(optionsHeld(withTime({ Mars: 0.5 * 3600 - 1, Venus: 1.5 * 3600 - 1, Jupiter: 3 * 3600 - 1 }))).toEqual({ kinds: [], allowance: 0 });
  });

  it('☉ grants an allowance point at levels 3, 6 and 8, ☿ and ☽ at 4, ♄ at 5', () => {
    expect(optionsHeld(withTime({ Sun: SUN_3 - 1 })).allowance).toBe(0);
    expect(optionsHeld(withTime({ Sun: SUN_3 })).allowance).toBe(1);
    expect(optionsHeld(withTime({ Sun: 24 * 3600 })).allowance).toBe(2);
    expect(optionsHeld(withTime({ Sun: 45.5 * 3600 })).allowance).toBe(3);
    expect(optionsHeld(withTime({ Mercury: 5 * 3600, Moon: 5 * 3600, Saturn: 8 * 3600 })).allowance).toBe(3);
    expect(optionsHeld(withTime({ Mercury: 4.9 * 3600, Moon: 4.9 * 3600, Saturn: 7.9 * 3600 })).allowance).toBe(0);
  });
});

describe('allowance from planets (spec 07, Settled)', () => {
  it('joins the base and the points bought', () => {
    const s = withTime({ Sun: SUN_3 }, habited());
    expect(allowance(s)).toEqual({ used: 0, total: 4 });
  });

  it('the buildings panel’s readout gives used of total, and the planets’ points as one figure (story 44)', () => {
    expect(buildingsReadout(habited()).allowance).toBe('0 of 3');
    expect(buildingsReadout(withTime({ Sun: 24 * 3600, Moon: 5 * 3600 }, habited())).allowance).toBe('0 of 6 · 3 from planets');
  });

  it('a session that crosses ☉’s level 3 grants its point from the next played second', () => {
    // ☉ 20 minutes short of level 3, four comb sites, 2,0 held by hand (the hive doesn't take it now, #340): the fourth waits on points until the level is crossed.
    const start = acted(placed(withTime({ Sun: SUN_3 - 20 * 60 }, alsoHeld(habited(), '2,0')), FOUR_COMBS), { type: 'beginFocus', habit: 'h1', minutes: 50, at: 0 });
    const before = advance(start, 20 * 60 - 1, 'focus');
    expect(allowance(before)).toEqual({ used: 3, total: 3 });
    const after = advance(advance(before, 1, 'focus'), 1, 'focus');
    expect(allowance(after)).toEqual({ used: 4, total: 4 });
  });

  it('tending, the bivouac’s time and an hour of tending change no level', () => {
    const s = withTime({ Sun: SUN_3 - 1 }, habited());
    const tended = advance(s, 3600, 'tending');
    expect(tended.planetTime).toEqual(s.planetTime);
    expect(planetLevel(tended.planetTime.Sun!, 'Sun')).toBe(2);
    expect(optionsHeld(tended)).toEqual(optionsHeld(s));
  });

  it('a swarm clears the points bought and keeps the points granted', () => {
    // Lilith fallen in a 15-minute untimed session; ☉'s level and a bought point spread over it: no play reaches either cheaply.
    const s = acted(advanceTo(lastCell(), 0), { type: 'beginFocus', habit: null, minutes: null, at: 0 });
    const fell = acted(advanceTo(s, 15 * 60_000), { type: 'endFocus', at: 15 * 60_000 }, { type: 'dismiss', at: 15 * 60_000 });
    const held = { ...fell, planetTime: { Sun: SUN_3 }, strength: { ...fell.strength, points: 1 } };
    expect(allowance(held).total).toBe(5);
    const swarmed = acted(held, { type: 'swarm', at: 15 * 60_000 });
    expect(swarmed.strength.points).toBe(0);
    expect(allowance(swarmed).total).toBe(4);
    expect(swarmed.planetTime).toEqual(held.planetTime);
  });

  it('an archive or a re-attunement leaves the points granted', () => {
    const s = withTime({ Sun: SUN_3, Moon: 5 * 3600 }, habited());
    const archived = acted(s, { type: 'archiveHabit', habit: 'h1', at: 0 });
    expect(optionsHeld(archived).allowance).toBe(2);
    expect(apply(s, { type: 'reattuneHabit', habit: 'h1', planet: 'Venus', at: 0 }).planetTime).toEqual(s.planetTime);
  });
});

describe('the planet row’s disclosure (spec 07, Disclosure)', () => {
  it('is false for a new game and stays false through ☉’s first level', () => {
    expect(showsPlanets(initialState())).toBe(false);
    expect(showsPlanets(withTime({ Sun: 2 * 3600, Moon: 3 * 3600 }))).toBe(false);
  });

  it('is true from the first option granted', () => {
    expect(showsPlanets(withTime({ Sun: SUN_3 }))).toBe(true);
  });
});

describe('the planet readout (spec 07, Engine)', () => {
  it('gives each planet in Tree order: its level, hours, hours to the next level, blessing, grants, next grant and habit', () => {
    // h1 Writing on ☽, h2 Running on ♂.
    const rows = planetReadout(withTime({ Sun: 6 * 3600, Moon: 4.5 * 3600 }, habited()));
    expect(rows.map((r) => r.planet)).toEqual(['Saturn', 'Jupiter', 'Mars', 'Sun', 'Venus', 'Mercury', 'Moon']);
    const sun = rows.find((r) => r.planet === 'Sun')!;
    expect(sun).toEqual({ planet: 'Sun', level: 3, hours: 6, toNext: 3, blessing: { effect: 'harvest', factor: expect.closeTo(1.03) }, granted: [{ type: 'allowance', points: 1 }], next: { level: 6, grant: { type: 'allowance', points: 1 } }, habit: null });
    const moon = rows.find((r) => r.planet === 'Moon')!;
    expect(moon).toEqual({ planet: 'Moon', level: 3, hours: 4.5, toNext: 0.5, blessing: { effect: 'breathers', factor: expect.closeTo(1.06) }, granted: [], next: { level: 4, grant: { type: 'allowance', points: 1 } }, habit: 'h1' });
    const mars = rows.find((r) => r.planet === 'Mars')!;
    expect(mars).toMatchObject({ level: 0, hours: 0, toNext: 0.5, blessing: { effect: 'strike', factor: 1 }, granted: [], next: { level: 1, grant: { type: 'kind', kind: 'spur' } }, habit: 'h2' });
  });

  it('gives no next grant once a planet has granted its last', () => {
    const sun = planetReadout(withTime({ Sun: 50 * 3600 })).find((r) => r.planet === 'Sun')!;
    expect(sun.granted).toHaveLength(3);
    expect(sun.next).toBeNull();
  });
});
