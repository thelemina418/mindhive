import { describe, expect, it } from 'vitest';
import { apply, hiveRates, honeyBreakdown, sameFactor, type RouteFactor, initialState, keyOf, type Action, type GameState, type Hex } from './engine';
import { toNumber } from './num';
import { openToTheAbyss } from '../pace/citrinitas.test-helper';
import { openToRing4 } from '../pace/rubedo.test-helper';

const A: Hex = { q: 1, r: 0 };
const B: Hex = { q: 2, r: 0 };
/** A ring-1 qliphah beside A that does not border B. */
const BESIDE_A: Hex = { q: 1, r: -1 };

const run = (s: GameState, ...actions: Action[]): GameState => actions.reduce(apply, s);
const place = (variety: 'Sol' | 'Luna', cell: Hex): Action => ({ type: 'place', variety, cell, at: 0 });
const target = (cell: Hex): Action => ({ type: 'target', cell, at: 0 });

/** The opening hive with `cells` opened as well and room for three ☉ and two ☽. */
function opened(...cells: Hex[]): GameState {
  const s = initialState();
  const extra = Object.fromEntries(cells.map((c) => [keyOf(c), { kind: 'open' } as const]));
  return { ...s, hive: { ...s.hive, cells: { ...s.hive.cells, ...extra }, allowance: { planets: { Sun: 3, Moon: 2 }, sigils: {} } } };
}

/** The product of every factor of the breakdown, from the sources' qi/s. */
const multipliedOut = (s: GameState, mode: 'focus' | 'breather' = 'focus'): number => {
  const b = honeyBreakdown(s, hiveRates(s, mode));
  return b.rows.reduce((product, row) => product * row.effect, toNumber(b.sources.qi));
};

const expectMultipliesOut = (s: GameState, mode: 'focus' | 'breather' = 'focus') => {
  const honey = toNumber(hiveRates(s, mode).honey);
  expect(honey).toBeGreaterThan(0);
  expect(multipliedOut(s, mode) / honey).toBeCloseTo(1, 9);
};

describe('the honey breakdown', () => {
  it('multiplies out to the honey/s of Sol on B through Luna on A: 2 qi/s, Tide, drain', () => {
    expectMultipliesOut(run(initialState(), place('Sol', B), place('Luna', A)));
  });

  it('multiplies out with signs levelled and a target diverting', () => {
    const s = run({ ...initialState(), elements: { Water: 3, Fire: 2, Raw: 1 } }, place('Sol', B), place('Luna', A), target(BESIDE_A));
    expectMultipliesOut(s);
    expectMultipliesOut(s, 'breather');
  });

  it('multiplies out with a stranded source beside a routed one', () => {
    const C: Hex = { q: -2, r: 0 };
    expectMultipliesOut(run(opened(C), place('Sol', A), place('Sol', C)));
  });

  it('multiplies out on a Citrinitas hive laid out to the Abyss, signs levelled', () => {
    const s = openToTheAbyss();
    expectMultipliesOut({ ...s, elements: { Fire: 8, Water: 6, Air: 4, Earth: 3, Raw: 2 } });
  });

  it('multiplies out on a Rubedo hive laid out to ring 4, Spirit filling the Stone', () => {
    expectMultipliesOut({ ...openToRing4(), elements: { Fire: 5, Water: 5, Earth: 2 } });
  });

  describe('route counts per planet', () => {
    const D: Hex = { q: 0, r: 1 };
    const C: Hex = { q: -2, r: 0 };
    const hive = () => run({ ...opened(D, C), elements: { Water: 3 } }, place('Sol', B), place('Luna', A), place('Sol', D), place('Sol', C));
    const row = (factor: RouteFactor) => honeyBreakdown(hive()).rows.find((r) => sameFactor(r.factor, factor));

    it('counts the sources and the routes: three ☉ sources, one stranded, so two routes', () => {
      const b = honeyBreakdown(hive());
      expect(b.sources.count).toBe(3);
      expect(b.sources.byPlanet).toEqual({ Sun: 3 });
      expect(b.routes).toBe(2);
      expect(row('stranded')?.routes).toBe(0);
    });

    it('counts ☉ on both routes and ☽ on one, at ×1 now no sign strengthens its ruler', () => {
      expect(row({ part: 'through', planet: 'Sun' })).toMatchObject({ routes: 2, nominal: 1, effect: 1 });
      expect(row({ part: 'through', planet: 'Moon' })).toMatchObject({ routes: 1, nominal: 1, effect: 1 });
    });

    it('shows an unsealed planet no route passes at 0 routes, and no sealed planet', () => {
      const b = honeyBreakdown(run({ ...opened(D), unsealed: ['Mercury'] }, place('Sol', A), place('Luna', D)));
      const through = b.rows.filter((r) => typeof r.factor === 'object' && r.factor.part === 'through');
      expect(through.map((r) => [r.factor, r.routes])).toEqual([
        [{ part: 'through', planet: 'Sun' }, 1],
        [{ part: 'through', planet: 'Mercury' }, 0],
        [{ part: 'through', planet: 'Moon' }, 0],
      ]);
    });

    it('takes a drain’s strongest factor as the harshest on any route: ×0.9 then ×0.85 on one, ×0.8 on the other, so ×0.765', () => {
      expect(row('drain')?.nominal).toBeCloseTo(0.765, 9);
    });
  });
});
