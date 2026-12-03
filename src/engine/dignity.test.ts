import { describe, expect, it } from 'vitest';
import { advanceTo, apply, hiveRates, honeyBreakdown, initialState, keyOf, dignityPlanets, planetDignity, reveal, TUNING, type Action, type GameState, type Hex, type Planet } from './engine';
import { hiddenFocus } from './focus.test-helper';
import { aside } from './target.test-helper';

const create = (s: GameState, name: string, planet: Planet) => apply(s, { type: 'createHabit', name, planet, at: 0 });

/** A visible session of `minutes` on `habit` (null: no habit), run to its end. */
function session(s: GameState, habit: string | null, minutes = 25): GameState {
  const at = s.clock ?? 0;
  const begun = apply(advanceTo(s, at), { type: 'beginFocus', habit, minutes, at });
  return apply(advanceTo(begun, at + minutes * 60_000), { type: 'endFocus', at: at + minutes * 60_000 });
}

describe('Dignity (spec 14)', () => {
  it('a session on a planet’s habit raises that planet’s Dignity by its credited hours', () => {
    const s = session(create(initialState(), 'Writing', 'Moon'), 'h1', 30);
    expect(planetDignity(s, 'Moon').hours).toBe(0.5);
    expect(planetDignity(s, 'Mercury').hours).toBe(0);
  });

  it('joins as the session ends, so the hive’s rates hold still through the session', () => {
    const s = create(initialState(), 'Writing', 'Moon');
    const midway = advanceTo(apply(advanceTo(s, 0), { type: 'beginFocus', habit: 'h1', minutes: 30, at: 0 }), 15 * 60_000);
    expect(midway.planetTime.Moon).toBe(15 * 60);
    expect(planetDignity(midway, 'Moon').hours).toBe(0);
  });

  it('☉ has Dignity only from its own habit, though all focus levels it (ADR 0013)', () => {
    const s = session(session(create(initialState(), 'Writing', 'Moon'), 'h1'), null);
    expect(s.planetTime.Sun).toBeGreaterThan(0);
    expect(planetDignity(s, 'Sun')).toEqual({ hours: 0, factor: 1 });
    const sol = session(create(initialState(), 'Writing', 'Sun'), 'h1');
    expect(planetDignity(sol, 'Sun').hours).toBeGreaterThan(0);
    expect(dignityPlanets(sol)).toEqual(['Sun']);
  });

  describe('away time', () => {
    const seconds = TUNING.awayStretch + 10;
    /** A hidden untimed ☽ session held for the honesty report, then ended. */
    const owed = () => apply(hiddenFocus(initialState(), 0, seconds), { type: 'endFocus', at: seconds * 1000 });

    it('counts toward Dignity once answered Working', () => {
      expect(planetDignity(owed(), 'Moon').hours).toBe(0);
      const s = apply(owed(), { type: 'answerHonesty', working: true, at: seconds * 1000 });
      expect(planetDignity(s, 'Moon').hours).toBeCloseTo(seconds / 3600);
    });

    it('does not count answered Not working', () => {
      const s = apply(owed(), { type: 'answerHonesty', working: false, at: seconds * 1000 });
      expect(planetDignity(s, 'Moon').hours).toBe(0);
    });
  });
});

describe('Dignity on routes (spec 14)', () => {
  const A: Hex = { q: 1, r: 0 };
  const B: Hex = { q: 2, r: 0 };
  /** Two ring-2 cells: from D, with its ring-1 neighbour (1,−1) left empty, the route runs D → C → A. */
  const C: Hex = { q: 2, r: -1 };
  const D: Hex = { q: 2, r: -2 };
  const run = (s: GameState, ...actions: Action[]): GameState => actions.reduce(apply, s);
  const place = (variety: 'Sol' | 'Luna', cell: Hex): Action => ({ type: 'place', variety, cell, at: 0 });
  /** Credited seconds of ☽ Dignity whose factor is ×1.25, whatever k is: 2^(0.25/k) − 1 hours. */
  const QUARTER = (2 ** (0.25 / TUNING.dignity.k) - 1) * 3600;
  /** The first hive: Sol on B behind Luna on A. */
  const firstHive = () => aside(run(initialState(), place('Sol', B), place('Luna', A)));
  /** Sol on D behind Luna on C behind Luna on A: one route through two ☽ glyphs. */
  function twoLunas(): GameState {
    const s = initialState();
    const open = { kind: 'open' } as const;
    const hive = { ...s.hive, cells: { ...s.hive.cells, [keyOf(C)]: open, [keyOf(D)]: open }, allowance: { planets: { Sun: 1, Moon: 2 }, sigils: {} } };
    return run({ ...s, hive }, place('Sol', D), place('Luna', C), place('Luna', A));
  }

  it('a ☽ Dignity of ×1.25 multiplies the qi Luna passes on, as ☽ ×1.25 from its signs would: 1.26 honey/s on the first hive', () => {
    // 1.008 honey/s with no Dignity (ruler.test.ts); Luna fixes her Tide before the factor.
    const rates = hiveRates({ ...firstHive(), dignity: { Moon: QUARTER } });
    expect(rates.honey.toNumber()).toBeCloseTo(1.26, 9);
    expect(rates.tide.toNumber()).toBeCloseTo(0.54, 9);
  });

  it('acts once per route, however many of the planet’s glyphs it passes, as a ruler’s signs do', () => {
    const dignified = hiveRates({ ...twoLunas(), dignity: { Moon: QUARTER } }).honey.toNumber();
    const plain = hiveRates(twoLunas()).honey.toNumber();
    expect(hiveRates(twoLunas()).routes[0]!.cells!.slice(0, 3)).toEqual([D, C, A]);
    expect(dignified).toBeCloseTo(plain * 1.25, 9);
  });

  it('shows in the honey breakdown as the planet’s Dignity, at its factor', () => {
    const s = { ...firstHive(), dignity: { Moon: QUARTER } };
    const row = honeyBreakdown(s).rows.find((r) => typeof r.factor === 'object' && r.factor.part === 'dignity');
    expect(row).toMatchObject({ factor: { part: 'dignity', planet: 'Moon' }, routes: 1 });
    expect(row!.nominal).toBeCloseTo(1.25, 9);
  });

  it('a hive without Dignity shows no Dignity row', () => {
    expect(honeyBreakdown(firstHive()).rows.some((r) => typeof r.factor === 'object' && r.factor.part === 'dignity')).toBe(false);
  });
});

describe('the Dignity Grimoire entry (spec 14)', () => {
  it('appears once a planet first has Dignity above none, and stays after a swarm clears it', () => {
    expect(reveal(initialState()).grimoire.appeared).not.toContain('Dignity');
    const s = reveal({ ...initialState(), dignity: { Moon: 60 } });
    expect(s.grimoire.appeared).toContain('Dignity');
    expect(reveal({ ...s, dignity: {} }).grimoire.appeared).toContain('Dignity');
  });

  it('a session with no habit, which levels only ☉, discloses nothing', () => {
    expect(reveal({ ...initialState(), planetTime: { Sun: 3600 }, dignity: {} }).grimoire.appeared).not.toContain('Dignity');
  });
});
