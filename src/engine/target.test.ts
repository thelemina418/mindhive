import { describe, expect, it } from 'vitest';
import { advance, apply, canTarget, hiveRates, motesOf, initialState, keyOf, type Action, type GameState, type Hex } from './engine';
import type { Num } from './num';
import type { Element } from './catalogue';
import { startFocus } from './focus.test-helper';

const A: Hex = { q: 1, r: 0 };
const B: Hex = { q: 2, r: 0 };
/** A ring-1 qliphah beside A that does not border B. */
const BESIDE_A: Hex = { q: 1, r: -1 };
/** Another ring-1 qliphah, beside the Heart only. */
const BESIDE_HEART: Hex = { q: -1, r: 0 };

/** Equal to within float rounding. */
const eq = (a: Num, b: number): boolean => Math.abs(a.toNumber() - b) < 1e-9;

const run = (s: GameState, ...actions: Action[]): GameState => actions.reduce(apply, s);
const place = (variety: 'Sol' | 'Luna', cell: Hex): Action => ({ type: 'place', variety, cell, at: 0 });
const target = (cell: Hex): Action => ({ type: 'target', cell, at: 0 });
const clear: Action = { type: 'clearTarget', at: 0 };

describe('target', () => {
  it('sets a ring-1 qliphah bordering the hive as the target on the first hive', () => {
    const s = run(initialState(), target(BESIDE_A));
    expect(s.hive.target).toEqual(BESIDE_A);
    expect(canTarget(initialState(), BESIDE_A)).toBe(true);
  });

  it('has no target on a fresh game', () => {
    expect(initialState().hive.target).toBeNull();
  });

  it('is refused outside tending', () => {
    const focusing = startFocus(initialState(), 0);
    expect(apply(focusing, target(BESIDE_A))).toBe(focusing);
  });

  it('is refused on an open cell, the Heart, an unmapped cell or one beyond the radius', () => {
    const s = initialState();
    for (const cell of [A, { q: 0, r: 0 }, { q: 3, r: 0 }, { q: 6, r: 0 }]) {
      expect(apply(s, target(cell))).toBe(s);
      expect(canTarget(s, cell)).toBe(false);
    }
  });

  it('is refused on a sealed cell beyond the radius, whatever its stored state', () => {
    const s = initialState();
    const narrowed: GameState = { ...s, hive: { ...s.hive, maxRadius: 1 } };
    // (2,-1) is sealed and borders A and B, but lies in ring 2.
    expect(apply(narrowed, target({ q: 2, r: -1 }))).toBe(narrowed);
  });

  it('is refused on a qliphah that borders no open cell nor the Heart', () => {
    // (-1,2) is the ☿ sanctum of the first hive, in ring 2, away from A and B.
    const s = initialState();
    expect(apply(s, target({ q: -1, r: 2 }))).toBe(s);
  });

  it('replaces the target with a second one, and clearTarget clears it', () => {
    const s = run(initialState(), target(BESIDE_A), target(BESIDE_HEART));
    expect(s.hive.target).toEqual(BESIDE_HEART);
    expect(apply(s, clear).hive.target).toBeNull();
  });

  it('leaves the very same state when re-targeting the target or clearing no target', () => {
    const s = run(initialState(), target(BESIDE_A));
    expect(apply(s, target(BESIDE_A))).toBe(s);
    const fresh = initialState();
    expect(apply(fresh, clear)).toBe(fresh);
  });

  it('refuses clearTarget outside tending', () => {
    const focusing = startFocus(run(initialState(), target(BESIDE_A)), 0);
    expect(apply(focusing, clear)).toBe(focusing);
  });

  it('reveals the Conquest Grimoire entry on the first target set', () => {
    expect(initialState().grimoire.appeared).not.toContain('Conquest');
    const s = run(initialState(), target(BESIDE_A), clear);
    expect(s.grimoire.appeared).toContain('Conquest');
  });
});

describe('diversion', () => {
  const puzzle = () => run(initialState(), place('Sol', B), place('Luna', A));

  it('with Sol on B and Luna on A, targeting the qliphah beside A only: diverts 0.252 qi/s, honey drops to 0.756/s', () => {
    // Luna passes 1.26, drained 20% → 1.008, diverts 25% → 0.252, leaving 0.756.
    const rates = hiveRates(run(puzzle(), target(BESIDE_A)));
    expect(Object.keys(rates.diversion)).toEqual([keyOf(BESIDE_A)]);
    expect(eq(rates.diversion[keyOf(BESIDE_A)]!, 0.252)).toBe(true);
    expect(eq(rates.honey, 0.756)).toBe(true);
    expect(eq(rates.forgone, 0.252)).toBe(true);
    expect(eq(rates.byCell[keyOf(A)]!.diverted, 0.252)).toBe(true);
    expect(eq(rates.byCell[keyOf(B)]!.diverted, 0)).toBe(true);
    // Tide is fixed before the drain and the diversion.
    expect(eq(rates.tide, 0.54)).toBe(true);
  });

  it('diverts nothing and forgoes nothing with no target', () => {
    const rates = hiveRates(puzzle());
    expect(rates.diversion).toEqual({});
    expect(eq(rates.forgone, 0)).toBe(true);
    expect(eq(rates.byCell[keyOf(A)]!.diverted, 0)).toBe(true);
  });

  it('compounds when several glyphs on one route border the target', () => {
    // (1,1) borders A and B. Sol: 2, drained 10% → 1.8, diverts 0.45 → 1.35.
    // Luna fixes 0.405, passes 0.945, drained 20% → 0.756, diverts 0.189 → 0.567.
    const rates = hiveRates(run(puzzle(), target({ q: 1, r: 1 })));
    expect(eq(rates.diversion['1,1']!, 0.639)).toBe(true);
    expect(eq(rates.byCell[keyOf(B)]!.diverted, 0.45)).toBe(true);
    expect(eq(rates.byCell[keyOf(A)]!.diverted, 0.189)).toBe(true);
    expect(eq(rates.honey, 0.567)).toBe(true);
    expect(eq(rates.forgone, 1.008 - 0.567)).toBe(true);
  });

  it('diverts nothing through a Conduit bordering the target', () => {
    const s = run(initialState(), place('Sol', B), target(BESIDE_A));
    const conduit: GameState = { ...s, hive: { ...s.hive, contents: { ...s.hive.contents, '1,0': { kind: 'sigil', sigil: 'Conduit' } } } };
    const rates = hiveRates(conduit);
    expect(eq(rates.diversion[keyOf(BESIDE_A)]!, 0)).toBe(true);
    expect(eq(rates.forgone, 0)).toBe(true);
  });

  it('diverts in breathers too, at the breather’s rates', () => {
    // No Tide fixed: Sol 1.8, Luna passes it, drained 20% → 1.44, diverts 0.36 → 1.08.
    const rates = hiveRates(run(puzzle(), target(BESIDE_A)), 'breather');
    expect(eq(rates.diversion[keyOf(BESIDE_A)]!, 0.36)).toBe(true);
    expect(eq(rates.honey, 1.08)).toBe(true);
  });

  it('lowers the honey focus makes, and tending still makes nothing', () => {
    const s = run(puzzle(), target(BESIDE_A));
    expect(advance(s, 100, 'tending')).toBe(s);
    expect(eq(advance(startFocus(s, 0), 100, 'focus').honey, 75.6)).toBe(true);
  });
});

describe('element-locked targets', () => {
  /** The state with `cell` locked to `lock`, its other fields kept. */
  const locked = (s: GameState, cell: Hex, lock: Element): GameState => {
    const at = s.hive.cells[keyOf(cell)];
    if (at?.kind !== 'sealed') throw new Error(`${keyOf(cell)} is not sealed`);
    return { ...s, hive: { ...s.hive, cells: { ...s.hive.cells, [keyOf(cell)]: { ...at, lock } } } };
  };

  it('takes the Water-tinted qi of a Luna bordering a Water-locked target', () => {
    const s = locked(run(initialState(), place('Sol', B), place('Luna', A)), BESIDE_A, 'Water');
    const rates = hiveRates(apply(s, target(BESIDE_A)));
    expect(eq(rates.diversion[keyOf(BESIDE_A)]!, 0.252)).toBe(true);
    expect(eq(rates.byCell[keyOf(A)]!.diverted, 0.252)).toBe(true);
    expect(eq(rates.honey, 0.756)).toBe(true);
  });

  it('gets nothing from a Sol’s raw qi, and honey/s is as with no target', () => {
    const s = locked(run(initialState(), place('Sol', A)), BESIDE_A, 'Water');
    const untargeted = hiveRates(s);
    const rates = hiveRates(apply(s, target(BESIDE_A)));
    expect(eq(rates.diversion[keyOf(BESIDE_A)]!, 0)).toBe(true);
    expect(eq(rates.byCell[keyOf(A)]!.diverted, 0)).toBe(true);
    expect(eq(rates.honey, untargeted.honey.toNumber())).toBe(true);
    expect(eq(rates.honey, 1.6)).toBe(true);
    expect(eq(rates.forgone, 0)).toBe(true);
  });

  it('charges a glyph of the wrong tint no diversion, and it passes all its qi on', () => {
    const s = locked(run(initialState(), place('Sol', B), place('Luna', A)), BESIDE_A, 'Air');
    const rates = hiveRates(apply(s, target(BESIDE_A)));
    expect(eq(rates.diversion[keyOf(BESIDE_A)]!, 0)).toBe(true);
    expect(eq(rates.byCell[keyOf(A)]!.diverted, 0)).toBe(true);
    expect(eq(rates.honey, 1.008)).toBe(true);
    expect(eq(rates.forgone, 0)).toBe(true);
  });

  it('on one route, takes only the matching glyph’s share', () => {
    // (1,1) borders A and B. Sol's raw 1.8 passes undiverted; Luna fixes 0.54,
    // passes 1.26, drained 20% → 1.008, diverts 0.252 → 0.756.
    const s = locked(run(initialState(), place('Sol', B), place('Luna', A)), { q: 1, r: 1 }, 'Water');
    const rates = hiveRates(apply(s, target({ q: 1, r: 1 })));
    expect(eq(rates.byCell[keyOf(B)]!.diverted, 0)).toBe(true);
    expect(eq(rates.byCell[keyOf(A)]!.diverted, 0.252)).toBe(true);
    expect(eq(rates.diversion['1,1']!, 0.252)).toBe(true);
  });

  it('leaves an ordinary target taking raw qi', () => {
    // Sol on A: 2, drained 20% → 1.6, diverts 0.4.
    const rates = hiveRates(run(initialState(), place('Sol', A), target(BESIDE_A)));
    expect(eq(rates.diversion[keyOf(BESIDE_A)]!, 0.4)).toBe(true);
    expect(eq(rates.honey, 1.2)).toBe(true);
  });
});

describe('motesOf: the glyphs diverting into the target', () => {
  /** Sol on B, Luna on A bordering the target beside A; Sol does not border it. */
  const aimed = () => run(initialState(), place('Sol', B), place('Luna', A), target(BESIDE_A));
  const motes = (s: GameState) => motesOf(s, hiveRates(s, s.session.mode === 'breather' ? 'breather' : 'focus'));

  it('names each glyph diverting in focus, with the tint of the qi it diverts', () => {
    const s = advance(startFocus(aimed(), 0, 90), 60, 'focus');
    const all = motes(s);
    expect(all.map(({ from, tint }) => ({ from, tint }))).toEqual([{ from: A, tint: 'Water' }]);
    expect(all[0]!.rate).toBeGreaterThan(0);
  });

  it('names them in a breather too', () => {
    const s = advance(apply({ ...aimed(), banked: 300 }, { type: 'takeBreather', at: 0 }), 60, 'breather');
    expect(motes(s).map((m) => m.from)).toEqual([A]);
  });

  it('names none in tending, while a focus session is paused, or with no target', () => {
    expect(motes(aimed())).toEqual([]);
    const paused = apply(advance(startFocus(aimed(), 0, 90), 60, 'focus'), { type: 'pause', at: 60_000 });
    expect(paused.session).toMatchObject({ mode: 'focus', paused: true });
    expect(motes(paused)).toEqual([]);
    expect(motes(run(advance(startFocus(run(initialState(), place('Luna', A)), 0, 90), 60, 'focus')))).toEqual([]);
  });
});
