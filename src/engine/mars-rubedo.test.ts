import { describe, expect, it } from 'vitest';
import { D as num } from './num';
import {
  apply,
  availableVarieties,
  cellsWithin,
  HEART,
  hiveRates,
  keyOf,
  levelThreshold,
  planetAllowance,
  reveal,
  type Action,
  type CellState,
  type GameState,
  type Hex,
  type Planet,
  type Variety,
} from './engine';
import { aside } from './target.test-helper';
import { crossed as abyssCrossed, edited, scenario, swarmed, unsealed, withPlanetTime } from './scenario.test-helper';

const HOUR = 3600;
const ALL: Planet[] = ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'];

/**
 * Three swarms in, every planet unsealed, ☉ and ♂ at `hours` of credited
 * time, and every cell within radius 4 open but the Heart, so no qliphah
 * drains a glyph unless a test seals one: Rubedo once the Abyss is crossed,
 * Citrinitas when `crossed` is false.
 */
function clear(hours: number, crossed = true): GameState {
  const cells = Object.fromEntries(cellsWithin(4).map((c) => [keyOf(c), keyOf(c) === keyOf(HEART) ? { kind: 'heart' } : { kind: 'open' }])) as Record<string, CellState>;
  return scenario(
    unsealed(...ALL),
    ...(crossed ? [abyssCrossed()] : []),
    swarmed(3),
    withPlanetTime({ Sun: levelThreshold(3, 'Sun') * HOUR, Mars: hours * HOUR }),
    // A radius-4 hive laid open but for the Heart, with no shells to fall and no target, as no swarm founds one.
    edited((s) => ({ ...s, hive: { ...s.hive, maxRadius: 4, cells, shells: {}, signShells: {}, target: null } })),
  );
}

/** `s` with each of `cells` sealed as an ordinary qliphah of resistance 1000, the first made the target when `target` is set, as no hive is laid (`edited`). */
const sealed = (s: GameState, cells: readonly Hex[], target = false): GameState =>
  edited((state) => {
    const qliphah: CellState = { kind: 'sealed', sanctum: null, resistance: num(1000), lock: null };
    const at = Object.fromEntries(cells.map((c) => [keyOf(c), qliphah]));
    return { ...state, hive: { ...state.hive, cells: { ...state.hive.cells, ...at }, target: target ? cells[0]! : state.hive.target } };
  })(s);

const run = (s: GameState, ...actions: Action[]): GameState => actions.reduce(apply, s);
const place = (variety: Variety, cell: Hex): Action => ({ type: 'place', variety, cell, at: 0 });

describe('♂’s Rubedo varieties: granted', () => {
  it('gives Enyalios at ♂ level 3 and Madim at ♂ level 7, in Rubedo only', () => {
    expect(availableVarieties(clear(levelThreshold(3, 'Mars') - 0.01), 'Mars')).toEqual(['Ares']);
    expect(availableVarieties(clear(levelThreshold(3, 'Mars')), 'Mars')).toEqual(['Ares', 'Enyalios']);
    expect(availableVarieties(clear(levelThreshold(7, 'Mars') - 0.01), 'Mars')).toEqual(['Ares', 'Enyalios']);
    expect(availableVarieties(clear(levelThreshold(7, 'Mars')), 'Mars')).toEqual(['Ares', 'Enyalios', 'Madim']);
    expect(availableVarieties(clear(levelThreshold(12, 'Mars'), false), 'Mars')).toEqual(['Ares']);
  });

  it('leaves ♂’s allowance as it was, shared by all three', () => {
    const level7 = levelThreshold(7, 'Mars');
    expect(planetAllowance(clear(level7), 'Mars')).toBe(planetAllowance(clear(level7, false), 'Mars'));
    const allowance = planetAllowance(clear(level7), 'Mars');
    const cells = cellsWithin(4).filter((c) => keyOf(c) !== keyOf(HEART));
    const full = run(clear(level7), ...cells.slice(0, allowance).map((c) => place('Ares', c)));
    expect(run(full, place('Madim', cells[allowance]!), place('Enyalios', cells[allowance]!)).hive.contents[keyOf(cells[allowance]!)]).toBeUndefined();
  });

  it('places each once granted, and refuses it before or outside Rubedo', () => {
    const at = (s: GameState, variety: Variety) => run(s, place(variety, { q: 1, r: 0 })).hive.contents['1,0'];
    expect(at(clear(levelThreshold(3, 'Mars')), 'Enyalios')).toEqual({ kind: 'glyph', planet: 'Mars', variety: 'Enyalios' });
    expect(at(clear(levelThreshold(7, 'Mars')), 'Madim')).toEqual({ kind: 'glyph', planet: 'Mars', variety: 'Madim' });
    expect(at(clear(levelThreshold(3, 'Mars') - 0.01), 'Enyalios')).toBeUndefined();
    expect(at(clear(levelThreshold(12, 'Mars'), false), 'Enyalios')).toBeUndefined();
    expect(at(clear(levelThreshold(12, 'Mars'), false), 'Madim')).toBeUndefined();
  });

  it('reveals each Grimoire entry once granted, in place of its variety-to-come entry', () => {
    const appeared = (s: GameState) => reveal(s).grimoire.appeared;
    expect(appeared(clear(levelThreshold(3, 'Mars')))).toContain('Enyalios');
    expect(appeared(clear(levelThreshold(3, 'Mars')))).not.toContain('Mars 3');
    expect(appeared(clear(levelThreshold(7, 'Mars')))).toEqual(expect.arrayContaining(['Enyalios', 'Madim']));
    expect(appeared(clear(levelThreshold(7, 'Mars')))).not.toContain('Mars 7');
    // In Citrinitas ♂ level 3 only promises a variety to come.
    expect(appeared(clear(levelThreshold(7, 'Mars'), false))).toEqual(expect.arrayContaining(['Mars 3', 'Mars 7']));
    expect(appeared(clear(levelThreshold(7, 'Mars'), false))).not.toContain('Enyalios');
  });
});

describe('Enyalios (♂’s second): charges down a straight line', () => {
  const rubedo = clear(levelThreshold(3, 'Mars'));
  // Sol S runs through the ♂ glyph E to the Heart; the target T lies three cells along E's east line.
  const E: Hex = { q: 1, r: 0 };
  const S: Hex = { q: 1, r: 1 };
  const T: Hex = { q: 4, r: 0 };
  const diverted = (s: GameState, into = T) => hiveRates(s).diversion[keyOf(into)]?.toNumber() ?? 0;

  it('diverts into a target at the end of a line of empty cells, beyond Ishtar’s reach', () => {
    const s = run(sealed(rubedo, [T], true), place('Sol', S), place('Enyalios', E));
    expect(hiveRates(s).routes[0]?.cells).toEqual([S, E, { q: 0, r: 0 }]);
    // Sol makes 2 qi/s; Enyalios, out of the qliphah's drain, diverts a quarter of it.
    expect(diverted(s)).toBe(0.5);
  });

  it('is what charges: Ares in its place diverts nothing', () => {
    expect(diverted(run(sealed(rubedo, [T], true), place('Sol', S), place('Ares', E)))).toBe(0);
  });

  it('is stopped by anything on the line, and reaches nothing off it', () => {
    const blocked = run(sealed(rubedo, [T, { q: 3, r: 0 }], true), place('Sol', S), place('Enyalios', E));
    expect(diverted(blocked)).toBe(0);
    const off: Hex = { q: 3, r: 1 };
    expect(diverted(run(sealed(rubedo, [off], true), place('Sol', S), place('Enyalios', E)), off)).toBe(0);
  });

  it('diverts beside the target like any glyph, and is drained there', () => {
    const beside: Hex = { q: 2, r: -1 };
    const s = run(sealed(rubedo, [beside], true), place('Sol', S), place('Enyalios', E));
    expect(diverted(s, beside)).toBeCloseTo(0.5 * 0.95);
  });
});

describe('Madim (♂’s third): a source kindled by the qliphoth beside it', () => {
  const rubedo = clear(levelThreshold(7, 'Mars'));
  const M: Hex = { q: 1, r: 0 };
  const honeyFrom = (s: GameState) => hiveRates(s).bySource[keyOf(M)]?.toNumber() ?? 0;

  it('emits nothing with no qliphah beside it', () => {
    const s = run(rubedo, place('Madim', M));
    expect(hiveRates(s).routes.map((r) => r.source)).toEqual([M]);
    expect(honeyFrom(s)).toBe(0);
  });

  it('emits half a Sol’s qi for each sealed cell beside it, multiplies it, and tints it Fire', () => {
    // Its target set aside, so all its qi reaches the Heart.
    const two = aside(run(sealed(rubedo, [{ q: 2, r: 0 }, { q: 2, r: -1 }]), place('Madim', M)));
    // 2 × 0.5 qi/s, ×2 by its Sulphur, less 2 × 5% drain: 1.8 qi/s of Fire at the Heart.
    expect(honeyFrom(two)).toBeCloseTo(1.8);
    expect(hiveRates(two).routes[0]?.tints).toEqual(['Fire', 'Fire']);
    const three = aside(run(sealed(rubedo, [{ q: 2, r: 0 }, { q: 2, r: -1 }, { q: 1, r: 1 }]), place('Madim', M)));
    expect(honeyFrom(three)).toBeCloseTo(3 * 0.85);
  });

  it('is what kindles: Ares in its place is no source', () => {
    const s = run(sealed(rubedo, [{ q: 2, r: 0 }, { q: 2, r: -1 }]), place('Ares', M));
    expect(hiveRates(s).routes).toEqual([]);
  });
});
