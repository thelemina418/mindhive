import { describe, expect, it } from 'vitest';
import { advance, apply, hiveRates, initialState, keyOf, rulerMultiplier, type Action, type GameState, type Hex } from './engine';
import { D, type Num } from './num';
import { startFlow } from './flow.test-helper';

describe('rulerMultiplier', () => {
  it('is ×1 for a planet with no sign levels', () => {
    expect(rulerMultiplier({}, 'Sun')).toBe(1);
  });

  it('is 1.25 per level of a sign the planet rules', () => {
    expect(rulerMultiplier({ Leo: 1 }, 'Sun')).toBeCloseTo(1.25);
    expect(rulerMultiplier({ Leo: 3 }, 'Sun')).toBeCloseTo(1.953125);
  });

  it('stacks signs with the same ruler multiplicatively: ♊ 2 and ♍ 1 give ☿ ×1.25³', () => {
    expect(rulerMultiplier({ Gemini: 2, Virgo: 1 }, 'Mercury')).toBeCloseTo(1.953125);
  });

  it('ignores signs ruled by other planets', () => {
    expect(rulerMultiplier({ Cancer: 4, Gemini: 2 }, 'Sun')).toBe(1);
  });
});

const A: Hex = { q: 1, r: 0 };
const B: Hex = { q: 2, r: 0 };
const run = (s: GameState, ...actions: Action[]): GameState => actions.reduce(apply, s);
const place = (variety: 'Sol' | 'Luna', cell: Hex): Action => ({ type: 'place', variety, cell, at: 0 });
const near = (n: Num, x: number) => expect(n.toNumber()).toBeCloseTo(x, 9);
const levels = (s: GameState, zodiac: GameState['zodiac']): GameState => ({ ...s, zodiac });
/** The first hive: Sol on B behind Luna on A, 1.008 honey/s and 0.54 Tide/s with no sign levels. */
const firstHive = () => run(initialState(), place('Sol', B), place('Luna', A));
/** A ring-1 qliphah beside A that does not border B. */
const BESIDE_A: Hex = { q: 1, r: -1 };

/** Sol on B behind Sol on A, B opened by editing only the cell map, with ☉ allowance for both. */
function twoSols(): GameState {
  const s = initialState();
  const hive = { ...s.hive, cells: { ...s.hive.cells, [keyOf(B)]: { kind: 'open' } as const }, allowance: { planets: { Sun: 2 }, sigils: {} } };
  return run({ ...s, hive }, place('Sol', B), place('Sol', A));
}

/** Sol on B behind a Conduit on A, the Conduit set into the contents directly. */
function conduitOnA(): GameState {
  const s = run(initialState(), place('Sol', B));
  return { ...s, hive: { ...s.hive, contents: { ...s.hive.contents, [keyOf(A)]: { kind: 'sigil', sigil: 'Conduit' } } } };
}

describe('the ruler multiplier in the router', () => {
  it('with Leo 1 on the first hive, multiplies the qi leaving Sol ×1.25: 1.26 honey/s', () => {
    // Sol: 1 ×2 ×1.25 = 2.5, drained 10% → 2.25. Luna fixes 30% (0.675), passes 1.575, drained 20% → 1.26.
    const rates = hiveRates(levels(firstHive(), { Leo: 1 }));
    near(rates.honey, 1.26);
    near(rates.tide, 0.675);
    near(rates.byCell[keyOf(A)]!.through, 2.25);
  });
});

describe('the ruler multiplier along a route', () => {
  it('with Cancer 1, multiplies the qi Luna passes on but not the Tide she fixes: 1.386 honey/s, 0.54 Tide/s', () => {
    // Sol: 2, drained 10% → 1.8. Luna fixes 0.54 from the qi entering her, passes 1.26 ×1.25 = 1.575, drained 20% → 1.26.
    // The Water qi then gets Cancer's triplicity bonus at the Heart: 1.26 ×1.1 = 1.386.
    const rates = hiveRates(levels(firstHive(), { Cancer: 1 }));
    near(rates.honey, 1.386);
    near(rates.tide, 0.54);
    near(rates.byCell[keyOf(A)]!.fixed, 0.54);
  });

  it('compounds through two Sols in a chain, ×(2 × 1.25) per Sol: 6.5 qi/s, 7.15 honey/s with Leo 1', () => {
    // Sol on B: 1 ×2.5 = 2.5, drained 10% → 2.25, ×2.5 at A = 5.625, drained 20% → 4.5.
    // Sol on A: 1 ×2.5, drained 20% → 2. 6.5 raw qi/s arrives (4.48 with no levels),
    // and raw qi counts as Fire, so Leo's bonus makes it 6.5 ×1.1 = 7.15 honey/s.
    near(hiveRates(levels(twoSols(), { Leo: 1 })).honey, 7.15);
  });

  it('applies the drain after the multiplier, and leaves a Conduit unmultiplied', () => {
    // Sol on B: 1 ×2 ×1.25 = 2.5, drained 10% → 2.25; the Conduit on A passes it whole.
    // The raw qi counts as Fire at the Heart: 2.25 ×1.1 = 2.475 honey/s.
    const rates = hiveRates(levels(conduitOnA(), { Leo: 1 }));
    near(rates.honey, 2.475);
    near(rates.byCell[keyOf(A)]!.through, 2.25);
  });

  it('diverts from the multiplied qi, and forgone still equals the honey drop', () => {
    // Leo 1: Luna passes 1.575, drained 20% → 1.26, diverts 25% → 0.315, leaving 0.945.
    const s = levels(run(firstHive(), { type: 'target', cell: BESIDE_A, at: 0 }), { Leo: 1 });
    const rates = hiveRates(s);
    near(rates.diversion[keyOf(BESIDE_A)]!, 0.315);
    near(rates.honey, 0.945);
    near(rates.forgone, 0.315);
    near(rates.forgone, hiveRates({ ...s, hive: { ...s.hive, target: null } }).honey.sub(rates.honey).toNumber());
  });
});

describe('rates after buying a sign', () => {
  /** The first hive in tending, holding 50 honey, reached through the public API. */
  const withFifty = (): GameState => ({ ...firstHive(), honey: D(50) });

  it('change at once when Leo is bought: 1.008 → 1.26 honey/s', () => {
    const s = withFifty();
    near(hiveRates(s).honey, 1.008);
    const bought = apply(s, { type: 'buySign', sign: 'Leo', max: false, at: 0 });
    expect(bought.zodiac).toEqual({ Leo: 1 });
    near(hiveRates(bought).honey, 1.26);
  });

  it('are a cache lookup on a state whose hive and levels are unchanged', () => {
    const bought = apply(withFifty(), { type: 'buySign', sign: 'Leo', max: false, at: 0 });
    const later: GameState = { ...bought, credited: 99, clock: 5 };
    expect(hiveRates(later)).toBe(hiveRates(bought));
  });

  it('make the same honey over one long advance as over many short ones', () => {
    const bought = apply(withFifty(), { type: 'buySign', sign: 'Leo', max: false, at: 0 });
    const flowing = startFlow(bought, 0);
    let many = flowing;
    for (let i = 0; i < 1000; i++) many = advance(many, 0.1, 'flow');
    near(many.honey, advance(flowing, 100, 'flow').honey.toNumber());
    near(advance(flowing, 100, 'flow').honey, 126);
  });
});
