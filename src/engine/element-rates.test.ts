import { describe, expect, it } from 'vitest';
import { advance, apply, hiveRates, initialState, type Action, type GameState, type Hex } from './engine';
import { D, type Num } from './num';
import { startFocus } from './focus.test-helper';
import { laidOut } from './target.test-helper';
import { inAlbedo } from './scenario.test-helper';

const A: Hex = { q: 1, r: 0 };
const B: Hex = { q: 2, r: 0 };
const run = laidOut;
const place = (variety: 'Sol' | 'Luna', cell: Hex): Action => ({ type: 'place', variety, cell, at: 0 });
const near = (n: Num, x: number) => expect(n.toNumber()).toBeCloseTo(x, 9);
/** The first hive: Sol on B behind Luna on A, 1.008 honey/s of Water qi with no element levels. */
const firstHive = () => run(initialState(), place('Sol', B), place('Luna', A));
const BUY_WATER: Action = { type: 'buyElement', element: 'Water', max: false, at: 0 };

describe('rates after buying an element level', () => {
  /** The first hive in tending, holding 80 honey, reached through the public API. */
  const withEighty = (): GameState => ({ ...firstHive(), honey: D(80) });

  it('change at once when 🜄 is bought: the Water qi arriving at 1.008 → 1.26 honey/s', () => {
    const s = withEighty();
    near(hiveRates(s).honey, 1.008);
    const bought = apply(s, BUY_WATER);
    expect(bought.elements).toEqual({ Water: 1 });
    near(hiveRates(bought).honey, 1.26);
  });

  it('stay the same when a sign of another element is bought: ♌ no longer strengthens its ruler (ADR 0015) and acts only on Fire qi (#207)', () => {
    const bought = apply({ ...inAlbedo(firstHive()), honey: D(50) }, { type: 'buySign', sign: 'Leo', max: false, at: 0 });
    expect(bought.zodiac).toEqual({ Leo: 1 });
    near(hiveRates(bought).honey, 1.008);
  });

  it('are a cache lookup on a state whose hive and levels are unchanged', () => {
    const bought = apply(withEighty(), BUY_WATER);
    const later: GameState = { ...bought, credited: 99, clock: 5 };
    expect(hiveRates(later)).toBe(hiveRates(bought));
  });

  it('make the same honey over one long advance as over many short ones', () => {
    const bought = apply(withEighty(), BUY_WATER);
    const focusing = startFocus(bought, 0);
    let many = focusing;
    for (let i = 0; i < 1000; i++) many = advance(many, 0.1, 'focus');
    near(many.honey, advance(focusing, 100, 'focus').honey.toNumber());
    near(advance(focusing, 100, 'focus').honey, 126);
  });
});
