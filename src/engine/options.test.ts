import { describe, expect, it } from 'vitest';
import { advance, advanceTo, propolis, apply, initialState, optionsHeld, planetLevel, planetReadout, buildingsReadout, showsPlanets, type GameState } from './engine';
import { lastCell } from './ground.test-helper';
import { acted, habited } from './cadence.test-helper';

/** A new game with `planetTime` already credited: hours play could reach, spread to keep the test fast. */
const withTime = (planetTime: GameState['planetTime'], state: GameState = initialState()): GameState => ({ ...state, planetTime });

/** ☉'s level 3, where it grants its first measure of propolis: 5.5 hours. */
const SUN_3 = 5.5 * 3600;

describe('options held (spec 07, Settled)', () => {
  it('a new game holds none', () => {
    expect(optionsHeld(initialState())).toEqual({ kinds: [], propolis: 0, champions: 0 });
  });

  it('holds the building kinds, the propolis and the champions’ room the levels have reached, ♃’s level 3 and ♂’s level 1 among them', () => {
    // ♀ 2 grants the nectary, ♃ 3 and ☉ 3 an measure of propolis each: 2. ♂ 1 grants room for one champion.
    expect(optionsHeld(withTime({ Mars: 0.5 * 3600, Venus: 1.5 * 3600, Jupiter: 3 * 3600, Sun: SUN_3 }))).toEqual({ kinds: ['nectary'], propolis: 2, champions: 1 });
    expect(optionsHeld(withTime({ Jupiter: 3 * 3600 })).propolis).toBe(1);
    expect(optionsHeld(withTime({ Mars: 0.5 * 3600 - 1, Venus: 1.5 * 3600 - 1, Jupiter: 3 * 3600 - 1 }))).toEqual({ kinds: [], propolis: 0, champions: 0 });
  });

  it('☉ grants an measure of propolis at levels 3, 6 and 8, ☿ and ☽ at 4, ♄ at 5', () => {
    expect(optionsHeld(withTime({ Sun: SUN_3 - 1 })).propolis).toBe(0);
    expect(optionsHeld(withTime({ Sun: SUN_3 })).propolis).toBe(1);
    expect(optionsHeld(withTime({ Sun: 24 * 3600 })).propolis).toBe(2);
    expect(optionsHeld(withTime({ Sun: 45.5 * 3600 })).propolis).toBe(3);
    expect(optionsHeld(withTime({ Mercury: 5 * 3600, Moon: 5 * 3600, Saturn: 8 * 3600 })).propolis).toBe(3);
    expect(optionsHeld(withTime({ Mercury: 4.9 * 3600, Moon: 4.9 * 3600, Saturn: 7.9 * 3600 })).propolis).toBe(0);
  });
});

describe('propolis from planets (spec 07, Settled)', () => {
  it('joins the base and the points bought', () => {
    const s = withTime({ Sun: SUN_3 }, habited());
    expect(propolis(s)).toEqual({ used: 0, total: 2 });
  });

  it('the buildings panel’s readout gives used of total, and the planets’ points as one figure (story 44)', () => {
    expect(buildingsReadout(habited()).propolis).toBe('0 of 1');
    expect(buildingsReadout(withTime({ Sun: 24 * 3600, Moon: 5 * 3600 }, habited())).propolis).toBe('0 of 4 · 3 from planets');
  });

  it('a session that crosses ☉’s level 3 grants its point from the next played second', () => {
    // ☉ 20 minutes short of level 3.
    const start = acted(withTime({ Sun: SUN_3 - 20 * 60 }, habited()), { type: 'beginFocus', habit: 'h1', minutes: 50, at: 0 });
    const before = advance(start, 20 * 60 - 1, 'focus');
    expect(propolis(before)).toEqual({ used: 0, total: 1 });
    const after = advance(before, 1, 'focus');
    expect(propolis(after)).toEqual({ used: 0, total: 2 });
  });

  it('tending, a swarm and an hour of tending change no level', () => {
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
    const held = { ...fell, planetTime: { Sun: SUN_3 }, strength: { ...fell.strength, propolis: 1 } };
    expect(propolis(held).total).toBe(3);
    const swarmed = acted(held, { type: 'swarm', at: 15 * 60_000 });
    expect(swarmed.strength.propolis).toBe(0);
    expect(propolis(swarmed).total).toBe(2);
    expect(swarmed.planetTime).toEqual(held.planetTime);
  });

  it('an archive or a re-attunement leaves the points granted', () => {
    const s = withTime({ Sun: SUN_3, Moon: 5 * 3600 }, habited());
    const archived = acted(s, { type: 'archiveHabit', habit: 'h1', at: 0 });
    expect(optionsHeld(archived).propolis).toBe(2);
    expect(apply(s, { type: 'reattuneHabit', habit: 'h1', planet: 'Venus', at: 0 }).planetTime).toEqual(s.planetTime);
  });
});

describe('the planet row’s disclosure (spec 07, Disclosure)', () => {
  it('is false for a new game and stays false through every planet’s first level', () => {
    expect(showsPlanets(initialState())).toBe(false);
    expect(showsPlanets(withTime({ Sun: 2 * 3600 - 1, Moon: 1.5 * 3600 - 1 }))).toBe(false);
  });

  it('is true from the first option granted, talisman points among them (☉ and ☽ at level 2)', () => {
    expect(showsPlanets(withTime({ Sun: SUN_3 }))).toBe(true);
    expect(showsPlanets(withTime({ Sun: 2 * 3600 }))).toBe(true);
    expect(showsPlanets(withTime({ Moon: 1.5 * 3600 }))).toBe(true);
  });
});

describe('the planet readout (spec 07, Engine)', () => {
  it('gives each planet in Tree order: its level, hours, hours to the next level, blessing, grants, next grant and habit', () => {
    // h1 Writing on ☽, h2 Running on ♂.
    const rows = planetReadout(withTime({ Sun: 6 * 3600, Moon: 4.5 * 3600 }, habited()));
    expect(rows.map((r) => r.planet)).toEqual(['Saturn', 'Jupiter', 'Mars', 'Sun', 'Venus', 'Mercury', 'Moon']);
    const sun = rows.find((r) => r.planet === 'Sun')!;
    expect(sun).toEqual({ planet: 'Sun', level: 3, hours: 6, toNext: 3, blessing: { effect: 'warmth', factor: expect.closeTo(1.03) }, granted: [{ type: 'propolis', propolis: 1 }], next: { level: 6, grant: { type: 'propolis', propolis: 1 } }, habit: null });
    const moon = rows.find((r) => r.planet === 'Moon')!;
    expect(moon).toEqual({ planet: 'Moon', level: 3, hours: 4.5, toNext: 0.5, blessing: { effect: 'breathers', factor: expect.closeTo(1.06) }, granted: [], next: { level: 4, grant: { type: 'propolis', propolis: 1 } }, habit: 'h1' });
    const mars = rows.find((r) => r.planet === 'Mars')!;
    expect(mars).toMatchObject({ level: 0, hours: 0, toNext: 0.5, blessing: { effect: 'strike', factor: 1 }, granted: [], next: { level: 1, grant: { type: 'champions', champions: 1 } }, habit: 'h2' });
  });

  it('gives no next grant once a planet has granted its last', () => {
    const sun = planetReadout(withTime({ Sun: 50 * 3600 })).find((r) => r.planet === 'Sun')!;
    expect(sun.granted).toHaveLength(3);
    expect(sun.next).toBeNull();
  });
});
