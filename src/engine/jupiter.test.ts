import { describe, expect, it } from 'vitest';
import {
  advance,
  apply,
  allowedPlanets,
  disclosure,
  generateHive,
  grimoireEntries,
  hexOf,
  hiveRates,
  initialState,
  keyOf,
  neighbours,
  planetAllowance,
  ring,
  signCost,
  signOpen,
  unsealedPlanets,
  type Action,
  type CellKey,
  type GameState,
  type Hex,
  type Planet,
  type Variety,
} from './engine';
import { D, type Num } from './num';
import { CATALOGUE } from './catalogue';
import type { SignLevels } from './state';
import { startFocus } from './focus.test-helper';

const run = (s: GameState, ...actions: Action[]): GameState => actions.reduce(apply, s);
const place = (variety: Variety, cell: Hex): Action => ({ type: 'place', variety, cell, at: 0 });
const target = (cell: Hex): Action => ({ type: 'target', cell, at: 0 });
/** Equal to within float rounding. */
const near = (a: Num, b: number): boolean => Math.abs(a.toNumber() - b) < 1e-9;

/** The second hive of a game that unsealed ☿ and ♀ in its first, made by editing the public state. */
function albedo(): GameState {
  const s = initialState();
  const unsealed: Planet[] = ['Mercury', 'Venus'];
  return { ...s, swarms: 1, unsealed, hive: generateHive(s.seed, 1, unsealed) };
}

/**
 * The ♃ sanctum of `albedo()`, the one ring-2 cell inside it and a ring-1
 * cell inside that, the two opened (as if conquered) and the sanctum's
 * resistance lowered to 10, by editing only the hive.
 */
function besideJupiter(state: GameState = albedo()) {
  const cell = hexOf(state.hive.sanctums.Jupiter!);
  const two = neighbours(cell).find((n) => ring(n) === 2)!;
  const one = neighbours(two).find((n) => ring(n) === 1)!;
  const at = state.hive.cells[keyOf(cell)]!;
  if (at.kind !== 'sealed' || at.sanctum !== 'Jupiter') throw new Error('no ♃ sanctum');
  const open = { kind: 'open' } as const;
  return {
    cell,
    two,
    one,
    state: {
      ...state,
      hive: { ...state.hive, cells: { ...state.hive.cells, [keyOf(two)]: open, [keyOf(one)]: open, [keyOf(cell)]: { ...at, resistance: D(10) } } },
    },
  };
}

/** Sol beside the ♃ sanctum, Luna carrying its qi to the Heart, run in focus until ♃ is conquered, then both taken off. */
function unsealJupiter(): GameState {
  const { cell, two, one, state } = besideJupiter();
  const placed = run(state, place('Sol', two), place('Luna', one), target(cell));
  const focused = advance(startFocus(placed, 0, 90), 1000, 'focus');
  return run(focused, { type: 'endFocus', at: 1_000_000 }, { type: 'remove', cell: two, at: 0 }, { type: 'remove', cell: one, at: 0 });
}

describe('unsealing ♃', () => {
  it('conquering the ♃ sanctum unseals ♃ for good', () => {
    const s = unsealJupiter();
    expect(s.unsealed).toEqual<Planet[]>(['Mercury', 'Venus', 'Jupiter']);
    expect(unsealedPlanets(s)).toContain('Jupiter');
  });

  it('grants allowance 1 and makes Zeus placeable, where before there was none', () => {
    expect(planetAllowance(albedo(), 'Jupiter')).toBe(0);
    expect(allowedPlanets(unsealJupiter())).toContain('Jupiter');
    expect(planetAllowance(unsealJupiter(), 'Jupiter')).toBe(1);
    const free = besideJupiter().two;
    const s = run(unsealJupiter(), place('Zeus', free));
    expect(s.hive.contents[keyOf(free)]).toEqual({ kind: 'glyph', planet: 'Jupiter', variety: 'Zeus' });
    expect(run(albedo(), place('Zeus', { q: 1, r: 0 })).hive.contents).toEqual({});
    expect(disclosure(unsealJupiter())).toContain('Zeus');
  });

  it('opens attunement to ♃', () => {
    const made = run(unsealJupiter(), { type: 'createHabit', name: 'Study', planet: 'Jupiter', at: 0 });
    expect(made.habits.at(-1)).toMatchObject({ name: 'Study', planet: 'Jupiter' });
    expect(run(albedo(), { type: 'createHabit', name: 'Study', planet: 'Jupiter', at: 0 }).habits.some((h) => h.planet === 'Jupiter')).toBe(false);
  });

  it('opens ♐ and ♓, which stay sealed signs before, and gives them costs', () => {
    for (const sign of ['Sagittarius', 'Pisces'] as const) {
      expect(signOpen(albedo(), sign)).toBe(false);
      expect(signOpen(unsealJupiter(), sign)).toBe(true);
      expect(signCost(unsealJupiter(), sign)).not.toBeNull();
      const buy: Action = { type: 'buySign', sign, max: false, at: 0 };
      expect(apply({ ...unsealJupiter(), honey: D(1e9) }, buy).zodiac[sign]).toBe(1);
      expect(apply({ ...albedo(), honey: D(1e9) }, buy).zodiac[sign]).toBeUndefined();
    }
  });

  it('reveals the Jupiter Grimoire entry once its sanctum is on the map, and Zeus once ♃ is unsealed', () => {
    const concepts = (s: GameState) => grimoireEntries(s).map((e) => e.concept);
    expect(concepts(initialState())).not.toContain('Jupiter');
    // Any action reveals what the edited state shows.
    const mapped = apply(albedo(), { type: 'clearTarget', at: 0 });
    expect(concepts(mapped)).toContain('Jupiter');
    expect(concepts(mapped)).not.toContain('Zeus');
    expect(concepts(unsealJupiter())).toContain('Zeus');
  });
});

describe('Zeus (♃)', () => {
  const A: Hex = { q: 1, r: 0 };
  const B: Hex = { q: 2, r: 0 };
  /** Beside A only, and beside the Heart: off the route B → A → Heart. */
  const BESIDE_A: Hex = { q: 1, r: -1 };
  /** Beside both A and B, off the route. */
  const BESIDE_BOTH: Hex = { q: 1, r: 1 };
  /** Beside B only, off the route. */
  const BESIDE_B: Hex = { q: 3, r: -1 };

  /**
   * The first hive with `glyphs` laid out by editing it: every cell named in
   * `layout` is opened, whether a glyph is given for it or not, so two
   * layouts that differ only in a Zeus drain the same. Sign levels `zodiac`.
   */
  function layout(glyphs: Partial<Record<CellKey, Variety>>, zodiac: SignLevels = {}): GameState {
    const s = initialState();
    const cells = { ...s.hive.cells };
    for (const c of [BESIDE_A, BESIDE_BOTH, BESIDE_B]) cells[keyOf(c)] = { kind: 'open' };
    const contents = Object.fromEntries(
      Object.entries(glyphs).map(([k, v]) => [k, { kind: 'glyph', planet: CATALOGUE[v!].planet, variety: v! }]),
    ) as GameState['hive']['contents'];
    return { ...s, zodiac, hive: { ...s.hive, cells, contents } };
  }
  const honey = (s: GameState) => hiveRates(s).honey;
  /** Sol on B, Hermes carrying its qi through A to the Heart. */
  const plain = { [keyOf(B)]: 'Sol', [keyOf(A)]: 'Hermes' } as const;
  /** Sol on B, Aphrodite on A: the reference for a Zeus on A, with no path to change ☉'s emission. */
  const throughA = { [keyOf(B)]: 'Sol', [keyOf(A)]: 'Aphrodite' } as const;
  /**
   * Yod (♃–☉, #72): a Zeus here shares a component with the ring-2 Sol on B,
   * so its emission is ×(1 + 0.1 × 2 rings × strength) as well. No reference
   * without ♃ can have Yod, so each ratio carries it: one Zeus, strength 1;
   * two, 1 + 0.5·ln 2.
   */
  const yod = (zeuses: 1 | 2) => 1 + 0.1 * 2 * (1 + 0.5 * Math.log(zeuses));

  it('tints passing qi Air', () => {
    expect(hiveRates(layout({ [keyOf(B)]: 'Sol', [keyOf(A)]: 'Zeus' })).routes[0]?.tints).toEqual([null, 'Air', 'Air']);
  });

  it('multiplies the qi on a route passing a glyph beside him ×1.5', () => {
    const ratio = honey(layout({ ...plain, [keyOf(BESIDE_A)]: 'Zeus' })).div(honey(layout(plain)));
    expect(near(ratio, 1.5 * yod(1))).toBe(true);
  });

  it('multiplies a route passing through him ×1.5, as Aphrodite in his place would not', () => {
    // Aphrodite, a Mercury glyph with no path to ☉'s emission here, is the plain reference (Hermes would activate Ayin).
    const ratio = honey(layout({ [keyOf(B)]: 'Sol', [keyOf(A)]: 'Zeus' })).div(honey(layout(throughA)));
    expect(near(ratio, 1.5 * yod(1))).toBe(true);
  });

  it('applies once per route with two Zeuses beside it', () => {
    const ratio = honey(layout({ ...plain, [keyOf(BESIDE_A)]: 'Zeus', [keyOf(BESIDE_B)]: 'Zeus' })).div(honey(layout(plain)));
    expect(near(ratio, 1.5 * yod(2))).toBe(true);
  });

  it('applies once per route when several of its glyphs border him', () => {
    const ratio = honey(layout({ ...plain, [keyOf(BESIDE_BOTH)]: 'Zeus' })).div(honey(layout(plain)));
    expect(near(ratio, 1.5 * yod(1))).toBe(true);
  });

  it('applies once per route when the route passes through one Zeus beside another', () => {
    const ratio = honey(layout({ [keyOf(B)]: 'Sol', [keyOf(A)]: 'Zeus', [keyOf(BESIDE_BOTH)]: 'Zeus' })).div(honey(layout(throughA)));
    expect(near(ratio, 1.5 * yod(2))).toBe(true);
  });

  it('leaves a route that passes no glyph beside him alone', () => {
    // BESIDE_B borders B; a route from a Sol on A alone does not pass B.
    const alone = { [keyOf(A)]: 'Sol' } as const;
    expect(near(honey(layout({ ...alone, [keyOf(BESIDE_B)]: 'Zeus' })).div(honey(layout(alone))), 1)).toBe(true);
  });

  it('depends on the layout, never on a level: ♃’s signs leave his factor at ×1.5', () => {
    for (const zodiac of [{}, { Sagittarius: 5, Pisces: 3 }, { Sagittarius: 20, Leo: 4 }] as SignLevels[]) {
      const ratio = honey(layout({ ...plain, [keyOf(BESIDE_A)]: 'Zeus' }, zodiac)).div(honey(layout(plain, zodiac)));
      expect(near(ratio, 1.5 * yod(1))).toBe(true);
    }
  });
});
