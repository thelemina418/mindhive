import { describe, expect, it } from 'vitest';
import { advance, apply, availableVarieties, HEART, hiveRates, grimoireEntries, initialState, keyOf, reveal, type Action, type GameState, type Hex, type Variety } from './engine';

const HOUR = 3600;

/** ☽ with `hours` of credited ☽ time, after `swarms` swarms, edited onto a fresh state. */
function moon(hours: number, swarms: number): GameState {
  const s = initialState();
  return { ...s, swarms, planetTime: { Moon: hours * HOUR } };
}

/** `s` with `cells` opened as well, reached by editing only the cell map. */
function opened(s: GameState, ...cells: Hex[]): GameState {
  const extra = Object.fromEntries(cells.map((c) => [keyOf(c), { kind: 'open' } as const]));
  return { ...s, hive: { ...s.hive, cells: { ...s.hive.cells, ...extra } } };
}

const run = (s: GameState, ...actions: Action[]): GameState => actions.reduce(apply, s);
const place = (variety: Variety, cell: Hex): Action => ({ type: 'place', variety, cell, at: 0 });

describe('Selene, ☽’s second variety', () => {
  it('is available only in Albedo, at ☽ level 3 or above', () => {
    expect(availableVarieties(moon(3, 0), 'Moon')).toEqual(['Luna']);
    expect(availableVarieties(moon(1.5, 1), 'Moon')).toEqual(['Luna']);
    expect(availableVarieties(moon(3, 1), 'Moon')).toEqual(['Luna', 'Selene']);
  });

  it('can be placed from the ☽ allowance', () => {
    const s = run(moon(3, 1), place('Selene', { q: 1, r: 0 }));
    expect(s.hive.contents['1,0']).toEqual({ kind: 'glyph', planet: 'Moon', variety: 'Selene' });
  });
});

describe('Selene in focus', () => {
  const A: Hex = { q: 1, r: 0 };
  // Beside both A and the Heart, off every route.
  const N: Hex = { q: 1, r: -1 };
  const albedo = opened(moon(3, 1), N);

  it('fixes Tide from a route beside it that does not pass through it', () => {
    // Sol on A makes 2 qi/s; Selene beside it fixes 30% (0.6); 1.4 is drained 15% (3 qliphoth) → 1.19.
    const rates = hiveRates(run(albedo, place('Sol', A), place('Selene', N)));
    expect(rates.routes).toEqual([{ source: A, cells: [A, HEART], tints: [null, null] }]);
    expect(rates.tide.toNumber()).toBeCloseTo(0.6);
    expect(rates.honey.toNumber()).toBeCloseTo(1.19);
  });

  it('fixes from every route beside her, each once', () => {
    // Two Sols beside her, each route making 2 qi/s as it leaves its source: 0.6 Tide/s from each.
    const W: Hex = { q: 0, r: -1 };
    const twoSols = { ...albedo, planetTime: { ...albedo.planetTime, Sun: 0.5 * HOUR } };
    const rates = hiveRates(run(opened(twoSols, W), place('Sol', A), place('Sol', W), place('Selene', N)));
    expect(rates.tide.toNumber()).toBeCloseTo(1.2);
  });

  it('fixes from her own route once, though it passes beside her first', () => {
    // Sol on B, Selene on A: the route B → A → Heart. Beside her at B she fixes 30% of 2 (0.6);
    // passing through her, nothing more. 1.4 drained 10% at B, 20% at A → 1.008 honey/s.
    const B: Hex = { q: 2, r: 0 };
    const rates = hiveRates(run(moon(3, 1), place('Sol', B), place('Selene', A)));
    expect(rates.routes[0]?.tints).toEqual([null, 'Water', 'Water']);
    expect(rates.tide.toNumber()).toBeCloseTo(0.6);
    expect(rates.honey.toNumber()).toBeCloseTo(1.008);
  });

  it('is what fixes it: Luna in its place fixes nothing from a route beside her', () => {
    const rates = hiveRates(run(albedo, place('Sol', A), place('Luna', N)));
    expect(rates.tide.toNumber()).toBe(0);
    expect(rates.honey.toNumber()).toBeCloseTo(1.7);
  });
});

describe('Selene in a breather', () => {
  const A: Hex = { q: 1, r: 0 };
  const B: Hex = { q: 2, r: 0 };
  const N: Hex = { q: 1, r: -1 };
  const albedo = opened(moon(3, 1), N);

  it('spares a glyph on a route beside her its drain, and fixes nothing', () => {
    // Sol on A makes 2 qi/s, undrained though 3 qliphoth border it.
    const rates = hiveRates(run(albedo, place('Sol', A), place('Selene', N)), 'breather');
    expect(rates.tide.toNumber()).toBe(0);
    expect(rates.honey.toNumber()).toBeCloseTo(2);
    expect(rates.byCell[keyOf(A)]?.drain).toBe(0);
  });

  it('spares nothing in focus: the same glyph is drained as usual', () => {
    const rates = hiveRates(run(albedo, place('Sol', A), place('Selene', N)));
    expect(rates.byCell[keyOf(A)]?.drain).toBeCloseTo(0.15);
  });

  it('is what spares it: Luna in her place leaves the drain', () => {
    const rates = hiveRates(run(albedo, place('Sol', A), place('Luna', N)), 'breather');
    expect(rates.honey.toNumber()).toBeCloseTo(1.7);
  });

  it('spares her own cell, but not a glyph on the route that is not beside her', () => {
    // Sol on B (not beside N) drained 10% → 1.8; Luna on A beside her, and Selene on A herself, undrained.
    const luna = hiveRates(run(albedo, place('Sol', B), place('Luna', A), place('Selene', N)), 'breather');
    expect(luna.honey.toNumber()).toBeCloseTo(1.8);
    const herself = hiveRates(run(moon(3, 1), place('Sol', B), place('Selene', A)), 'breather');
    expect(herself.honey.toNumber()).toBeCloseTo(2);
  });
});

describe('Selene in tending', () => {
  it('produces nothing: no honey, no Tide', () => {
    const N: Hex = { q: 1, r: -1 };
    const s = run(opened(moon(3, 1), N), place('Sol', { q: 1, r: 0 }), place('Selene', N));
    const after = advance(s, 600, 'tending');
    expect(after.honey).toEqual(s.honey);
    expect(after.tide).toEqual(s.tide);
  });
});

describe('the Grimoire', () => {
  const appeared = (s: GameState) => grimoireEntries(reveal(s)).map((e) => e.concept);

  it('reveals Selene’s entry when she is granted, not before', () => {
    expect(appeared(moon(3, 1))).toContain('Selene');
    expect(appeared(moon(3, 0))).not.toContain('Selene');
    expect(appeared(moon(1.5, 1))).not.toContain('Selene');
  });
});
