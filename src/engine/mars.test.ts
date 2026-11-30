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
  type GameState,
  type Hex,
  type Planet,
  type Variety,
} from './engine';
import { D, type Num } from './num';
import type { Element } from './catalogue';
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
 * The ♂ sanctum of `albedo()`, a ring-2 cell inside it and a ring-1 cell
 * inside that, the two opened (as if conquered) and the sanctum's resistance
 * lowered to 10, by editing only the hive.
 */
function besideMars(state: GameState = albedo()) {
  const cell = hexOf(state.hive.sanctums.Mars!);
  const two = neighbours(cell).find((n) => ring(n) === 2)!;
  const one = neighbours(two).find((n) => ring(n) === 1)!;
  const at = state.hive.cells[keyOf(cell)]!;
  if (at.kind !== 'sealed' || at.sanctum !== 'Mars') throw new Error('no ♂ sanctum');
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

/** Sol beside the ♂ sanctum, Luna carrying its qi to the Heart, run in focus until ♂ is conquered, then both taken off. */
function unsealMars(): GameState {
  const { cell, two, one, state } = besideMars();
  const placed = run(state, place('Sol', two), place('Luna', one), target(cell));
  const focused = advance(startFocus(placed, 0, 90), 1000, 'focus');
  return run(focused, { type: 'endFocus', at: 1_000_000 }, { type: 'remove', cell: two, at: 0 }, { type: 'remove', cell: one, at: 0 });
}

describe('unsealing ♂', () => {
  it('conquering the ♂ sanctum unseals ♂ for good', () => {
    const s = unsealMars();
    expect(s.unsealed).toEqual<Planet[]>(['Mercury', 'Venus', 'Mars']);
    expect(unsealedPlanets(s)).toContain('Mars');
  });

  it('grants allowance 1 and makes Ares placeable, where before there was none', () => {
    expect(planetAllowance(albedo(), 'Mars')).toBe(0);
    expect(allowedPlanets(unsealMars())).toContain('Mars');
    expect(planetAllowance(unsealMars(), 'Mars')).toBe(1);
    const free = besideMars().two;
    const s = run(unsealMars(), place('Ares', free));
    expect(s.hive.contents[keyOf(free)]).toEqual({ kind: 'glyph', planet: 'Mars', variety: 'Ares' });
    expect(run(albedo(), place('Ares', { q: 1, r: 0 })).hive.contents).toEqual({});
    expect(disclosure(unsealMars())).toContain('Ares');
  });

  it('opens attunement to ♂', () => {
    const made = run(unsealMars(), { type: 'createHabit', name: 'Training', planet: 'Mars', at: 0 });
    expect(made.habits.at(-1)).toMatchObject({ name: 'Training', planet: 'Mars' });
    expect(run(albedo(), { type: 'createHabit', name: 'Training', planet: 'Mars', at: 0 }).habits.some((h) => h.planet === 'Mars')).toBe(false);
  });

  it('opens ♈ and ♏, which stay sealed signs before, and gives them costs', () => {
    for (const sign of ['Aries', 'Scorpio'] as const) {
      expect(signOpen(albedo(), sign)).toBe(false);
      expect(signOpen(unsealMars(), sign)).toBe(true);
      expect(signCost(unsealMars(), sign)).not.toBeNull();
      const buy: Action = { type: 'buySign', sign, max: false, at: 0 };
      expect(apply({ ...unsealMars(), honey: D(1e9) }, buy).zodiac[sign]).toBe(1);
      expect(apply({ ...albedo(), honey: D(1e9) }, buy).zodiac[sign]).toBeUndefined();
    }
  });

  it('reveals the Mars Grimoire entry once its sanctum is on the map, and Ares once ♂ is unsealed', () => {
    const concepts = (s: GameState) => grimoireEntries(s).map((e) => e.concept);
    expect(concepts(initialState())).not.toContain('Mars');
    // Any action reveals what the edited state shows.
    const mapped = apply(albedo(), { type: 'clearTarget', at: 0 });
    expect(concepts(mapped)).toContain('Mars');
    expect(concepts(mapped)).not.toContain('Ares');
    expect(concepts(unsealMars())).toContain('Ares');
  });
});

describe('Ares (♂)', () => {
  const A: Hex = { q: 1, r: 0 };
  const B: Hex = { q: 2, r: 0 };
  /** A ring-1 qliphah beside A that does not border B. */
  const BESIDE_A: Hex = { q: 1, r: -1 };

  /** The first hive with Sol on B, `variety` on A and BESIDE_A targeted, locked to `lock`; ♂ and ♀ allowed by editing the hive. */
  function diverting(variety: Variety, lock: Element | null = null): GameState {
    const s = initialState();
    const at = s.hive.cells[keyOf(BESIDE_A)]!;
    if (at.kind !== 'sealed') throw new Error('BESIDE_A is not a qliphah');
    const hive = {
      ...s.hive,
      cells: { ...s.hive.cells, [keyOf(BESIDE_A)]: { ...at, lock } },
      allowance: { ...s.hive.allowance, planets: { ...s.hive.allowance.planets, Mars: 1, Venus: 1 } },
    };
    return run({ ...s, unsealed: ['Mars'], hive }, place('Sol', B), place(variety, A), target(BESIDE_A));
  }

  it('tints passing qi Fire', () => {
    expect(hiveRates(diverting('Ares')).routes[0]?.tints).toEqual([null, 'Fire', 'Fire']);
  });

  it('doubles the qi counted against resistance and leaves honey unchanged', () => {
    // Sol 2, drained 10% → 1.8. A glyph on A, drained 20%, diverts 25%: 0.36, and 1.08 flows on.
    // Aphrodite, a Mercury glyph with no path to ☉'s emission here, is the plain reference.
    const plain = hiveRates(diverting('Aphrodite'));
    const ares = hiveRates(diverting('Ares'));
    expect(near(plain.diversion[keyOf(BESIDE_A)]!, 0.36)).toBe(true);
    expect(near(ares.diversion[keyOf(BESIDE_A)]!, 0.72)).toBe(true);
    expect(near(ares.byCell[keyOf(A)]!.diverted, 0.72)).toBe(true);
    expect(near(ares.honey, 1.08)).toBe(true);
    expect(near(ares.forgone, 0.36)).toBe(true);
    // forgone is still the honey the target costs.
    const untargeted = hiveRates({ ...diverting('Ares'), hive: { ...diverting('Ares').hive, target: null } });
    expect(near(untargeted.honey.sub(ares.honey), ares.forgone.toNumber())).toBe(true);
  });

  it('absorbs twice as fast in focus', () => {
    const absorbed = (v: Variety) => advance(startFocus(diverting(v), 0, 90), 100, 'focus').absorbed[keyOf(BESIDE_A)]!;
    expect(near(absorbed('Ares'), 72)).toBe(true);
    expect(near(absorbed('Aphrodite'), 36)).toBe(true);
  });

  it('is the one glyph that diverts into a Fire-locked qliphah', () => {
    expect(near(hiveRates(diverting('Aphrodite', 'Fire')).diversion[keyOf(BESIDE_A)]!, 0)).toBe(true);
    expect(near(hiveRates(diverting('Ares', 'Fire')).diversion[keyOf(BESIDE_A)]!, 0.72)).toBe(true);
  });
});
