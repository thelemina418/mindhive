import { describe, expect, it } from 'vitest';
import { advance, apply, HEART, hiveRates, initialState, keyOf, touchingPairs, type Action, type CellKey, type GameState, type Hex, type Variety } from './engine';
import { CATALOGUE } from './catalogue';
import { hiddenFocus, startFocus } from './focus.test-helper';

/** Ring 2, the NE corner. */
const S: Hex = { q: 2, r: -2 };
/** Ring 2, beside S along the ring, and outward of A. */
const X: Hex = { q: 2, r: -1 };
/** Ring 1. */
const A: Hex = { q: 1, r: 0 };
/** Ring 3, outward of X. */
const OUT: Hex = { q: 3, r: -1 };
/** Ring 2, outward of A. */
const B: Hex = { q: 2, r: 0 };

/** The first hive with `glyphs` laid out on opened cells, by editing the public state. */
function layout(glyphs: Partial<Record<CellKey, Variety>>): GameState {
  const s = initialState();
  const cells = { ...s.hive.cells };
  for (const k of Object.keys(glyphs)) cells[k] = { kind: 'open' };
  const contents = Object.fromEntries(
    Object.entries(glyphs).map(([k, v]) => [k, { kind: 'glyph', planet: CATALOGUE[v!].planet, variety: v! }]),
  ) as GameState['hive']['contents'];
  return { ...s, hive: { ...s.hive, cells, contents } };
}

describe('Kronos (♄): restriction', () => {
  it('refuses a route a step along its own ring, where Hermes in its place carries it', () => {
    const through = (v: Variety) => hiveRates(layout({ [keyOf(S)]: 'Sol', [keyOf(X)]: v, [keyOf(A)]: 'Hermes' })).routes[0]?.cells;
    expect(through('Hermes')).toEqual([S, X, A, HEART]);
    expect(through('Kronos')).toBeNull();
  });

  it('lets a route step to it from outward and on inward', () => {
    const rates = hiveRates(layout({ [keyOf(OUT)]: 'Sol', [keyOf(X)]: 'Kronos', [keyOf(A)]: 'Hermes' }));
    expect(rates.routes[0]?.cells).toEqual([OUT, X, A, HEART]);
  });

  it('on ring 1, steps inward into the Heart', () => {
    const rates = hiveRates(layout({ [keyOf(B)]: 'Sol', [keyOf(A)]: 'Kronos' }));
    expect(rates.routes[0]?.cells).toEqual([B, A, HEART]);
  });

  it('closes the same sides to path contact: a Sol beside it along its ring does not touch it, one outward does', () => {
    expect(touchingPairs(layout({ [keyOf(S)]: 'Sol', [keyOf(X)]: 'Kronos' }).hive, ['Saturn', 'Sun'])).toEqual([]);
    expect(touchingPairs(layout({ [keyOf(OUT)]: 'Sol', [keyOf(X)]: 'Kronos' }).hive, ['Saturn', 'Sun'])).toEqual([[X, OUT]]);
  });
});

/** Ring 1, off every route here: a Kronos on it has no qi passing. */
const W: Hex = { q: -1, r: 0 };
const run = (s: GameState, ...actions: Action[]): GameState => actions.reduce(apply, s);
/** Sol on B, its qi passing a Kronos on A into the Heart. */
const kronosOnA = () => layout({ [keyOf(B)]: 'Sol', [keyOf(A)]: 'Kronos' });

/** A 25-minute session on `s`: `visibleSeconds` in view, then `hiddenSeconds` hidden, then ended. */
function session(s: GameState, visibleSeconds: number, hiddenSeconds = 0): GameState {
  let at = advance(startFocus(s, 0), visibleSeconds, 'focus');
  if (hiddenSeconds > 0) at = advance(apply(at, { type: 'hide', at: 0 }), hiddenSeconds, 'focus');
  return run(at, { type: 'show', at: 0 }, { type: 'endFocus', at: 1_500_000 });
}

describe('Kronos (♄): crystals', () => {
  it('a new hive has none', () => {
    expect(initialState().hive.crystals).toEqual([]);
  });

  it('a visible session ending crystallises the cell of a Kronos qi passes through', () => {
    expect(session(kronosOnA(), 600).hive.crystals).toEqual([keyOf(A)]);
  });

  it('leaves the cell of a Kronos with no qi passing alone', () => {
    const s = layout({ [keyOf(B)]: 'Sol', [keyOf(A)]: 'Hermes', [keyOf(W)]: 'Kronos' });
    expect(session(s, 600).hive.crystals).toEqual([]);
  });

  it('a hidden session crystallises only once answered Working', () => {
    const owed = apply(hiddenFocus(kronosOnA(), 0), { type: 'endFocus', at: 1_900_000 });
    expect(owed.hive.crystals).toEqual([]);
    expect(apply(owed, { type: 'answerHonesty', working: true, at: 0 }).hive.crystals).toEqual([keyOf(A)]);
    expect(apply(owed, { type: 'answerHonesty', working: false, at: 0 }).hive.crystals).toEqual([]);
  });

  it('a breather crystallises nothing', () => {
    const s = { ...kronosOnA(), banked: 300 };
    const breathed = run(s, { type: 'takeBreather', at: 0 }, { type: 'endBreather', at: 300_000 });
    expect(breathed.hive.crystals).toEqual([]);
  });

  it('survives moving Kronos', () => {
    const ended = session(kronosOnA(), 600);
    const open = { ...ended, hive: { ...ended.hive, cells: { ...ended.hive.cells, [keyOf(W)]: { kind: 'open' as const } } } };
    const moved = apply(open, { type: 'move', from: A, to: W, at: 0 });
    expect(moved.hive.contents[keyOf(W)]).toMatchObject({ variety: 'Kronos' });
    expect(moved.hive.crystals).toEqual([keyOf(A)]);
  });

  it('a swarm clears them', () => {
    const s = { ...session(kronosOnA(), 600), unsealed: ['Mercury', 'Venus'] as const };
    expect(apply({ ...s, unsealed: [...s.unsealed] }, { type: 'swarm', at: 0 }).hive.crystals).toEqual([]);
  });
});

describe('a crystal', () => {
  /** Sol on B, Hermes carrying its qi through A to the Heart, crystals on `crystals`. */
  const crystalled = (...crystals: Hex[]) => {
    const s = layout({ [keyOf(B)]: 'Sol', [keyOf(A)]: 'Hermes' });
    return { ...s, hive: { ...s.hive, crystals: crystals.map(keyOf) } };
  };
  const honey = (s: GameState) => hiveRates(s).honey.toNumber();

  it('multiplies the qi on a route through it ×1.5, with no Kronos left on the hive', () => {
    expect(honey(crystalled(A)) / honey(crystalled())).toBeCloseTo(1.5, 9);
  });

  it('multiplies a route through two crystals once', () => {
    expect(honey(crystalled(A, B)) / honey(crystalled())).toBeCloseTo(1.5, 9);
  });

  it('leaves a route that passes no crystal alone', () => {
    expect(honey(crystalled(W)) / honey(crystalled())).toBeCloseTo(1, 9);
  });
});
