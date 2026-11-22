import { describe, expect, it } from 'vitest';
import {
  cellsWithin,
  hiveRates,
  initialState,
  keyOf,
  PATHS,
  type CellKey,
  type GameState,
  type Hex,
  type Planet,
  type Variety,
} from './engine';
import { D, type Num } from './num';
import { CATALOGUE, type Element } from './catalogue';

/** Ring 1, east of the Heart. */
const A: Hex = { q: 1, r: 0 };
/** Ring 2, east of A. */
const B: Hex = { q: 2, r: 0 };

/** Equal to within float rounding. */
const near = (a: Num | undefined, b: number): boolean => a !== undefined && Math.abs(a.toNumber() - b) < 1e-9;

interface Layout {
  /** The glyph on each cell; each cell named is opened. */
  readonly glyphs: Readonly<Record<CellKey, Variety>>;
  /** The target, if any. */
  readonly target?: Hex;
  /** Each qliphah's lock, where it has one. */
  readonly locks?: Readonly<Record<CellKey, Element>>;
  /** The qi already absorbed by a qliphah. */
  readonly absorbed?: Readonly<Record<CellKey, Num>>;
  /** Albedo (one swarm, the default) or Nigredo, whose conquests pick no target. */
  readonly swarms?: number;
}

const ALL: Planet[] = ['Mercury', 'Venus', 'Mars', 'Jupiter'];

/**
 * A radius-3 hive with every cell sealed (resistance 1 000, no lock, no
 * sanctum) but the Heart and the cells `glyphs` names, laid out by editing
 * only the hive, so every drain and diversion here is known from the layout.
 */
function layout({ glyphs, target, locks = {}, absorbed = {}, swarms = 1 }: Layout): GameState {
  const s = initialState();
  const cells: Record<CellKey, GameState['hive']['cells'][CellKey]> = {};
  for (const c of cellsWithin(3)) {
    const k = keyOf(c);
    cells[k] = k === keyOf({ q: 0, r: 0 })
      ? { kind: 'heart' }
      : glyphs[k]
        ? { kind: 'open' }
        : { kind: 'sealed', sanctum: null, resistance: D(1000), lock: locks[k] ?? null };
  }
  const contents = Object.fromEntries(
    Object.entries(glyphs).map(([k, v]) => [k, { kind: 'glyph', planet: CATALOGUE[v].planet, variety: v }]),
  ) as GameState['hive']['contents'];
  return {
    ...s,
    swarms,
    unsealed: ALL,
    absorbed,
    hive: { ...s.hive, maxRadius: 3, cells, contents, target: target ?? null, sanctums: {} },
  };
}

const at = (...pairs: [Hex, Variety][]): Record<CellKey, Variety> =>
  Object.fromEntries(pairs.map(([c, v]) => [keyOf(c), v]));
const names = (s: GameState) => hiveRates(s).paths.map((p) => p.path);

describe('the five Albedo paths', () => {
  const pairs: [string, Variety, Variety][] = [
    ['Teth', 'Zeus', 'Ares'],
    ['Lamed', 'Ares', 'Sol'],
    ['Yod', 'Zeus', 'Sol'],
    ['Kaph', 'Zeus', 'Aphrodite'],
    ['Mem', 'Ares', 'Hermes'],
  ];

  for (const [path, a, b] of pairs) {
    it(`${path} is active while ${a} and ${b} share a component, at strength 1 for one link`, () => {
      const both = hiveRates(layout({ glyphs: at([A, a], [B, b]) })).paths;
      expect(both.map((p) => [p.path, p.strength])).toEqual([[path, 1]]);
      expect(names(layout({ glyphs: at([A, a]) }))).toEqual([]);
      expect(names(layout({ glyphs: at([B, b]) }))).toEqual([]);
    });
  }

  it('follows the Golden Dawn attributions, each with its letter and trump', () => {
    const table = Object.fromEntries(
      (['Teth', 'Lamed', 'Yod', 'Kaph', 'Mem'] as const).map((p) => [p, [PATHS[p].planets, PATHS[p].letter, PATHS[p].trump]]),
    );
    expect(table).toEqual({
      Teth: [['Jupiter', 'Mars'], 'ט', 'Strength'],
      Lamed: [['Mars', 'Sun'], 'ל', 'Justice'],
      Yod: [['Jupiter', 'Sun'], 'י', 'Hermit'],
      Kaph: [['Jupiter', 'Venus'], 'כ', 'Wheel of Fortune'],
      Mem: [['Mars', 'Mercury'], 'מ', 'Hanged Man'],
    });
  });
});

