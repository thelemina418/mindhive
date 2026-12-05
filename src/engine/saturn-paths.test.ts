import { describe, expect, it } from 'vitest';
import { cellsWithin, hiveRates, initialState, keyOf, PATHS, type CellKey, type GameState, type Hex, type Planet, type Variety } from './engine';
import { D, type Num } from './num';
import { CATALOGUE } from './catalogue';

/** Ring 1, east of the Heart. */
const A: Hex = { q: 1, r: 0 };
/** Ring 2, outward of A. */
const B: Hex = { q: 2, r: 0 };
/** Ring 3, outward of B: off the route from B, inside its component. */
const C: Hex = { q: 3, r: 0 };
/** Ring 1, beside A and not B: the target. */
const T: Hex = { q: 1, r: -1 };

/** Equal to within float rounding. */
const near = (a: Num | number | undefined, b: number): boolean =>
  a !== undefined && Math.abs((typeof a === 'number' ? a : a.toNumber()) - b) < 1e-9;

const ALL: Planet[] = ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'];

interface Layout {
  readonly glyphs: readonly [Hex, Variety][];
  readonly crystals?: readonly Hex[];
  readonly target?: Hex;
}

/**
 * A Citrinitas-style radius-3 hive, every cell sealed (resistance 1 000, no
 * lock) but the Heart and the glyphs' cells, by editing only the hive.
 */
function layout({ glyphs, crystals = [], target }: Layout): GameState {
  const s = initialState();
  const opened = new Set(glyphs.map(([c]) => keyOf(c)));
  const cells: Record<CellKey, GameState['hive']['cells'][CellKey]> = {};
  for (const c of cellsWithin(3)) {
    const k = keyOf(c);
    cells[k] = k === keyOf({ q: 0, r: 0 }) ? { kind: 'heart' } : opened.has(k) ? { kind: 'open' } : { kind: 'sealed', sanctum: null, resistance: D(1000), lock: null };
  }
  const contents = Object.fromEntries(
    glyphs.map(([c, v]) => [keyOf(c), { kind: 'glyph', planet: CATALOGUE[v].planet, variety: v }]),
  ) as GameState['hive']['contents'];
  return {
    ...s,
    swarms: 3,
    unsealed: ALL,
    hive: { ...s.hive, maxRadius: 3, cells, contents, target: target ?? null, sanctums: {}, crystals: crystals.map(keyOf) },
  };
}

describe('the two ♄ paths', () => {
  it('follow the Golden Dawn attributions, each with its letter and trump', () => {
    expect([PATHS.Zain.ends, PATHS.Zain.letter, PATHS.Zain.trump]).toEqual([['Saturn', 'Sun'], 'ז', 'Lovers']);
    expect([PATHS.Cheth.ends, PATHS.Cheth.letter, PATHS.Cheth.trump]).toEqual([['Saturn', 'Mars'], 'ח', 'Chariot']);
  });

  for (const [path, other] of [['Zain', 'Sol'], ['Cheth', 'Ares']] as const) {
    it(`${path} is active while Kronos and ${other} share a component, at strength 1 for one link`, () => {
      const paths = hiveRates(layout({ glyphs: [[B, other], [A, 'Kronos']] })).paths;
      expect(paths.find((p) => p.path === path)?.strength).toBe(1);
      expect(hiveRates(layout({ glyphs: [[B, other], [A, 'Hermes']] })).paths.map((p) => p.path)).not.toContain(path);
    });
  }
});

describe('Zain (♄–☉): a crystal multiplies qi +0.5 more, × strength', () => {
  /** Honey/s of Sol on B routed through A, with A a crystal or not. */
  const ratio = (glyphs: [Hex, Variety][]) =>
    hiveRates(layout({ glyphs, crystals: [A] })).honey.div(hiveRates(layout({ glyphs })).honey).toNumber();

  it('without Zain a crystal is ×1.5', () => {
    expect(near(ratio([[B, 'Sol'], [A, 'Hermes']]), 1.5)).toBe(true);
  });

  it('with Zain at strength 1 a crystal is ×2', () => {
    expect(near(ratio([[B, 'Sol'], [A, 'Kronos']]), 2)).toBe(true);
  });

  it('scales with strength: a second Kronos makes it 1.5 + 0.5 × 1.3466', () => {
    expect(near(ratio([[B, 'Sol'], [A, 'Kronos'], [C, 'Kronos']]), 1.5 + 0.5 * (1 + 0.5 * Math.log(2)))).toBe(true);
  });
});

describe('Cheth (♄–♂): qi diverted counts +25% against resistance, × strength', () => {
  /** Ring 2, beside A (across rings, which Kronos leaves open) and B, off the route. */
  const BY_A: Hex = { q: 1, r: 1 };
  /** The qi/s Kronos on A diverts into T, with `byA` beside Kronos and off the route. */
  const diverted = (byA: Variety, more: [Hex, Variety][] = []) =>
    hiveRates(layout({ glyphs: [[B, 'Sol'], [A, 'Kronos'], [BY_A, byA], ...more], target: T })).byCell[keyOf(A)]!.diverted;

  it('with Ares beside Kronos, diverted qi counts ×1.25 against a Kronos in its place', () => {
    expect(near(diverted('Ares').div(diverted('Kronos')), 1.25)).toBe(true);
  });

  it('scales with strength: a second Kronos makes it 1 + 0.25 × 1.3466', () => {
    /** Ring 3, beside BY_A but not A: a second Kronos beside the Ares, off the route, forming no ♄ decan shape with the Kronos on A and BY_A (#208). */
    const D3: Hex = { q: 2, r: 1 };
    const ratio = diverted('Ares', [[D3, 'Kronos']]).div(diverted('Kronos', [[D3, 'Kronos']]));
    expect(near(ratio, 1 + 0.25 * (1 + 0.5 * Math.log(2)))).toBe(true);
  });
});
