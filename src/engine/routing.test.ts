import { describe, expect, it } from 'vitest';
import { apply, hiveRates, initialState, keyOf, type Action, type GameState, type Hex } from './engine';
import { eq } from './num';
import { TUNING } from './catalogue';
import { laidOut } from './target.test-helper';
import { all, clockAt, edited, inBreather, opened as openedCells, scenario } from './scenario.test-helper';

const A: Hex = { q: 1, r: 0 };
const B: Hex = { q: 2, r: 0 };

/** The opening hive with `cells` opened as well, and a ☉ allowance of 3, which the first hive never starts with (`edited`). */
const opened = (...cells: Hex[]): GameState =>
  scenario(edited((s) => ({ ...s, hive: { ...s.hive, allowance: { planets: { Sun: 3, Moon: 1 }, sigils: {} } } })), openedCells(...cells));

const run = laidOut;
const place = (variety: 'Sol' | 'Luna', cell: Hex): Action => ({ type: 'place', variety, cell, at: 0 });

describe('hiveRates', () => {
  it('makes 1.6 honey/s with Sol on A, next to the Heart: 2 qi/s drained 20%', () => {
    const s = run(initialState(), place('Sol', A));
    expect(eq(hiveRates(s).honey, 1.6)).toBe(true);
  });

  it('strands Sol on B while A is empty: no route and no honey', () => {
    const rates = hiveRates(run(initialState(), place('Sol', B)));
    expect(eq(rates.honey, 0)).toBe(true);
    expect(rates.routes).toEqual([{ source: B, cells: null, tints: null }]);
  });

  it('routes Sol on B through a glyph on A', () => {
    const rates = hiveRates(run(initialState(), place('Sol', B), place('Luna', A)));
    expect(rates.routes.map((r) => r.cells)).toEqual([[B, A, { q: 0, r: 0 }]]);
  });

  it('carries the tint of the qi leaving each cell of a route: raw at Sol, Water from Luna on', () => {
    const [route] = hiveRates(run(initialState(), place('Sol', B), place('Luna', A))).routes;
    expect(route?.tints).toEqual([null, 'Water', 'Water']);
  });

  it('with Sol on B (drained 10%) and Luna on A (drained 20%): 1.008 honey/s and 0.54 Tide/s', () => {
    // Sol: 1 ×2 = 2, drained 10% → 1.8. Luna fixes 30% (0.54), passes 1.26, drained 20% → 1.008.
    const rates = hiveRates(run(initialState(), place('Sol', B), place('Luna', A)));
    expect(eq(rates.honey, 1.008)).toBe(true);
    expect(eq(rates.tide, 0.54)).toBe(true);
  });

  it('with Sol on A and Luna on B, passes no qi through Luna: 1.6 honey/s and no Tide', () => {
    const rates = hiveRates(run(initialState(), place('Sol', A), place('Luna', B)));
    expect(eq(rates.honey, 1.6)).toBe(true);
    expect(eq(rates.tide, 0)).toBe(true);
    expect(rates.byCell['2,0']).toBeUndefined();
  });

  it('multiplies qi passing through a second Sol, adding that Sol’s own emission', () => {
    // Sol on B: 1 → ×2 → drained 10% = 1.8 → ×2 at A → drained 20% = 2.88; Sol on A: 1 → ×2 → drained 20% = 1.6.
    expect(eq(hiveRates(run(opened(), place('Sol', B), place('Sol', A))).honey, 4.48)).toBe(true);
  });

  it('reports no Tide without Luna, and no diversion into a target no glyph reaches', () => {
    const rates = hiveRates(run(initialState(), place('Sol', A)));
    expect(eq(rates.tide, 0)).toBe(true);
    expect(Object.values(rates.diversion).every((v) => eq(v, 0))).toBe(true);
  });

  describe('among routes of equal length', () => {
    // From SRC (1,1), both A (1,0), NW of it, and LEFT (0,1), W of it, lie next to the Heart.
    const SRC: Hex = { q: 1, r: 1 };
    const LEFT: Hex = { q: 0, r: 1 };
    const HEART: Hex = { q: 0, r: 0 };
    /** Sol on SRC and on A, Luna on LEFT, with `more` opened too and `target` targeted. */
    const twoWays = (target: Hex, ...more: Hex[]): GameState =>
      run(opened(SRC, LEFT, ...more), place('Sol', SRC), place('Luna', LEFT), place('Sol', A), { type: 'target', cell: target, at: 0 });
    const routeOf = (s: GameState) => hiveRates(s).routes.find((r) => keyOf(r.source) === keyOf(SRC))?.cells;

    it('takes the one past the target, even when it is drained more', () => {
      // (-1,1) borders LEFT, not A. LEFT is drained 15% (three qliphoth), A 10% (two).
      expect(routeOf(twoWays({ q: -1, r: 1 }))).toEqual([SRC, LEFT, HEART]);
    });

    it('when both pass the target, takes the one least drained, against the direction order', () => {
      // (0,2) borders SRC, so both routes pass it. With (-1,1) and (-1,2) open, LEFT is drained 5%, A 10%.
      expect(routeOf(twoWays({ q: 0, r: 2 }, { q: -1, r: 1 }, { q: -1, r: 2 }))).toEqual([SRC, LEFT, HEART]);
    });

    it('when they tie on both, takes the earlier direction in E, NE, NW, W, SW, SE order', () => {
      // With (-1,2) open, LEFT and A are both drained 10%; A is NW of SRC, LEFT W.
      expect(routeOf(twoWays({ q: 0, r: 2 }, { q: -1, r: 2 }))).toEqual([SRC, A, HEART]);
    });
  });

  describe('per cell', () => {
    it('reports the qi/s entering a glyph and the sources whose routes pass through it', () => {
      const { byCell } = hiveRates(run(initialState(), place('Sol', B), place('Luna', A)));
      // Sol on B makes 2 qi/s, drained 10% on leaving it.
      expect(eq(byCell['1,0']!.through, 1.8)).toBe(true);
      expect(byCell['1,0']!.sources).toEqual([B]);
      // A source's own emission passes through it.
      expect(eq(byCell['2,0']!.through, 1)).toBe(true);
      expect(byCell['2,0']!.sources).toEqual([B]);
    });

    it('has no entry for a glyph no qi passes through, nor for the Heart', () => {
      const { byCell } = hiveRates(run(initialState(), place('Sol', A), place('Luna', B)));
      expect(byCell['2,0']).toBeUndefined();
      expect(byCell['0,0']).toBeUndefined();
    });

    it('sums the qi of every route through a cell', () => {
      // Sol on B (1 → 2, drained to 1.8) passes through Sol on A, which adds its own 1: 2.8 enters A.
      const { byCell } = hiveRates(run(opened(), place('Sol', B), place('Sol', A)));
      expect(eq(byCell['1,0']!.through, 2.8)).toBe(true);
      expect(byCell['1,0']!.sources).toEqual([B, A]);
    });

    it('reports each glyph’s own contribution: the Tide/s it fixes', () => {
      // Sol on B → Luna on A: 1.8 qi/s enters Luna, which fixes 30% of it in focus.
      const s = run(initialState(), place('Sol', B), place('Luna', A));
      const flow = hiveRates(s).byCell;
      expect(eq(flow['1,0']!.fixed, 0.54)).toBe(true);
      expect(eq(flow['2,0']!.fixed, 0)).toBe(true);
      // In a breather Luna fixes nothing.
      expect(eq(hiveRates(s, 'breather').byCell['1,0']!.fixed, 0)).toBe(true);
    });

    it('reports the honey/s each source makes at the Heart, zero when stranded', () => {
      expect(eq(hiveRates(run(initialState(), place('Sol', B), place('Luna', A))).bySource['2,0']!, 1.008)).toBe(true);
      expect(eq(hiveRates(run(initialState(), place('Sol', B))).bySource['2,0']!, 0)).toBe(true);
    });
  });

  describe('drain', () => {
    it('reports each glyph’s drain: 5% per sealed neighbour, unmapped cells not counted', () => {
      // A borders four sealed cells; B borders two, its other three neighbours unmapped.
      const { byCell } = hiveRates(run(initialState(), place('Sol', B), place('Luna', A)));
      expect(byCell['1,0']!.drain).toBeCloseTo(0.2);
      expect(byCell['2,0']!.drain).toBeCloseTo(0.1);
    });

    it('does not count a neighbour that is open', () => {
      // Opening the cell NE of A leaves A three sealed neighbours: 2 qi/s drained 15%.
      const rates = hiveRates(run(opened({ q: 1, r: -1 }), place('Sol', A)));
      expect(rates.byCell['1,0']!.drain).toBeCloseTo(0.15);
      expect(eq(rates.honey, 1.7)).toBe(true);
    });

    it('is capped at 100%', () => {
      const tuning = TUNING.conquest as { drainPerQliphah: number };
      const was = tuning.drainPerQliphah;
      tuning.drainPerQliphah = 0.5;
      try {
        const rates = hiveRates(run(initialState(), place('Sol', A)));
        expect(rates.byCell['1,0']!.drain).toBe(1);
        expect(eq(rates.honey, 0)).toBe(true);
      } finally {
        tuning.drainPerQliphah = was;
      }
    });

    it('drains breather rates the same way, Luna fixing nothing', () => {
      // 2 qi/s drained 10% at Sol on B, then 20% at Luna on A: 1.44 honey/s.
      const rates = hiveRates(run(initialState(), place('Sol', B), place('Luna', A)), 'breather');
      expect(rates.honey.toNumber()).toBeCloseTo(1.44);
      expect(eq(rates.tide, 0)).toBe(true);
    });
  });

    it('is computed once per layout, not per tick', () => {
    const s = run(initialState(), place('Sol', A));
    const later = all(clockAt(0), clockAt(5_000))(s);
    expect(hiveRates(later)).toBe(hiveRates(s));
  });
});

describe('placing glyphs', () => {
  const contents = (s: GameState) => s.hive.contents;

  it('places a glyph from the allowance onto an open cell while tending', () => {
    expect(contents(run(initialState(), place('Sol', A)))).toEqual({ '1,0': { kind: 'glyph', planet: 'Sun', variety: 'Sol' } });
  });

  it.each<[string, GameState, Action]>([
    ['during focus', run(initialState(), { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 }, { type: 'beginFocus', habit: 'h1', minutes: 25, at: 0 }), place('Sol', A)],
    [
      'during a breather',
      scenario(inBreather()),
      place('Sol', A),
    ],
    ['on the Heart', initialState(), place('Sol', { q: 0, r: 0 })],
    ['on a sealed cell', initialState(), place('Sol', { q: 0, r: 1 })],
    ['on an unmapped cell', initialState(), place('Sol', { q: 3, r: 0 })],
    ['off the hive', initialState(), place('Sol', { q: 9, r: 0 })],
    ['on an occupied cell', run(initialState(), place('Luna', A)), place('Sol', A)],
    ['beyond the allowance', run(initialState(), place('Sol', A)), place('Sol', B)],
  ])('leaves the state unchanged %s', (_, s, action) => {
    expect(apply(s, action)).toBe(s);
  });

  it('refuses a variety the hive holds no allowance for', () => {
    const s = initialState();
    expect(apply(s, { type: 'place', variety: 'Hermes', cell: A, at: 0 })).toBe(s);
  });

  it('moves a glyph to an empty open cell, keeping the allowance used once', () => {
    const s = run(initialState(), place('Sol', A), { type: 'move', from: A, to: B, at: 0 });
    expect(contents(s)).toEqual({ '2,0': { kind: 'glyph', planet: 'Sun', variety: 'Sol' } });
    // Still one Sol placed of one allowed: another is refused.
    expect(apply(s, place('Sol', A))).toBe(s);
  });

  it.each<[string, GameState, Action]>([
    ['from an empty cell', initialState(), { type: 'move', from: A, to: B, at: 0 }],
    ['onto an occupied cell', run(initialState(), place('Sol', A), place('Luna', B)), { type: 'move', from: A, to: B, at: 0 }],
    ['onto itself', run(initialState(), place('Sol', A)), { type: 'move', from: A, to: A, at: 0 }],
    ['onto the Heart', run(initialState(), place('Sol', A)), { type: 'move', from: A, to: { q: 0, r: 0 }, at: 0 }],
    ['onto a sealed cell', run(initialState(), place('Sol', A)), { type: 'move', from: A, to: { q: 0, r: 1 }, at: 0 }],
    [
      'during focus',
      run(initialState(), place('Sol', A), { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 }, { type: 'beginFocus', habit: 'h1', minutes: 25, at: 0 }),
      { type: 'move', from: A, to: B, at: 0 },
    ],
  ])('refuses a move %s', (_, s, action) => {
    expect(apply(s, action)).toBe(s);
  });

  it('swaps the glyphs on two cells, keeping the allowance', () => {
    const s = run(initialState(), place('Sol', A), place('Luna', B), { type: 'swap', a: A, b: B, at: 0 });
    expect(contents(s)).toEqual({
      '1,0': { kind: 'glyph', planet: 'Moon', variety: 'Luna' },
      '2,0': { kind: 'glyph', planet: 'Sun', variety: 'Sol' },
    });
    // The swap reroutes: Sol on B behind Luna on A is the first puzzle's layout.
    expect(eq(hiveRates(s).honey, 1.008)).toBe(true);
  });

  it.each<[string, GameState, Action]>([
    ['with an empty cell', run(initialState(), place('Sol', A)), { type: 'swap', a: A, b: B, at: 0 }],
    ['with itself', run(initialState(), place('Sol', A)), { type: 'swap', a: A, b: A, at: 0 }],
    ['with the Heart', run(initialState(), place('Sol', A)), { type: 'swap', a: A, b: { q: 0, r: 0 }, at: 0 }],
    [
      'during focus',
      run(initialState(), place('Sol', A), place('Luna', B), { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 }, { type: 'beginFocus', habit: 'h1', minutes: 25, at: 0 }),
      { type: 'swap', a: A, b: B, at: 0 },
    ],
  ])('refuses a swap %s', (_, s, action) => {
    expect(apply(s, action)).toBe(s);
  });

  it('removes a glyph, returning it to the allowance', () => {
    const s = run(initialState(), place('Sol', A), { type: 'remove', cell: A, at: 0 });
    expect(contents(s)).toEqual({});
    expect(contents(apply(s, place('Sol', B)))).toEqual({ '2,0': { kind: 'glyph', planet: 'Sun', variety: 'Sol' } });
  });

  it('refuses a remove from an empty cell or outside tending', () => {
    const empty = initialState();
    expect(apply(empty, { type: 'remove', cell: A, at: 0 })).toBe(empty);
    const focusing = run(initialState(), place('Sol', A), { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 }, { type: 'beginFocus', habit: 'h1', minutes: 25, at: 0 });
    expect(apply(focusing, { type: 'remove', cell: A, at: 0 })).toBe(focusing);
  });
});
