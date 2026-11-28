import { describe, expect, it } from 'vitest';
import { PLAYERS } from './registry';
import { apply, canTarget, cellsWithin, divertedInto, generateHive, initialState, keyOf, ring, type GameState, type Hex, type Planet } from '../engine/engine';
import { D, gt } from '../engine/num';

const move = (id: string) => PLAYERS.searching.find((s) => s.id === id)!;
const target = move('target-goal-sanctum-first');

/** The first seed's ☿ sanctum, on a ring-2 edge cell, and one of the two ring-1 cells between it and the Heart. */
const MERCURY = { q: -1, r: 2 };
const INNER = { q: -1, r: 1 };
const A = { q: 1, r: 0 };
const B = { q: 2, r: 0 };

/** The first hive with `cells` open (as if conquered), editing only the hive, Luna on A and Sol on B. */
function laidOutWith(cells: Hex[]): GameState {
  const state = initialState();
  const open = Object.fromEntries(cells.map((c) => [keyOf(c), { kind: 'open' as const }]));
  const opened = { ...state, hive: { ...state.hive, cells: { ...state.hive.cells, ...open } } };
  return [
    { type: 'place' as const, variety: 'Luna' as const, cell: A, at: 0 },
    { type: 'place' as const, variety: 'Sol' as const, cell: B, at: 0 },
  ].reduce(apply, opened);
}

const placeAll = move('place-all-allowance');

describe('the searching player’s placement', () => {
  it('puts Sol on B and Luna on A in the opening hive, so Sol routes through Luna', () => {
    expect(placeAll.tend(initialState(), 0).hive.contents).toEqual({
      '2,0': { kind: 'glyph', planet: 'Sun', variety: 'Sol' },
      '1,0': { kind: 'glyph', planet: 'Moon', variety: 'Luna' },
    });
  });

  it('places a Conduit like a non-source glyph, filling the gap on a source’s route', () => {
    // Allowance edited on the hive, as engine fixtures do: one Sol and one Conduit.
    const start = initialState();
    const state = { ...start, hive: { ...start.hive, allowance: { planets: { Sun: 1 }, sigils: { Conduit: 1 } } } };
    expect(placeAll.tend(state, 0).hive.contents).toEqual({
      '2,0': { kind: 'glyph', planet: 'Sun', variety: 'Sol' },
      '1,0': { kind: 'sigil', sigil: 'Conduit' },
    });
  });

  it('changes nothing once the allowance is all placed', () => {
    const placed = placeAll.tend(initialState(), 0);
    expect(placeAll.tend(placed, 0)).toBe(placed);
  });
});

describe('the searching player’s targeting', () => {
  it('targets the Goal’s sanctum first when some layout diverts into it, keeping that layout', () => {
    // ☿ borders the open, empty (-1,1). Nothing diverts into it as laid out,
    // but moving a glyph onto (-1,1) does; ring-1 qliphoth would fall far sooner.
    const targeted = target.tend(laidOutWith([INNER]), 0);
    expect(targeted.hive.target).toEqual(MERCURY);
    expect(targeted.hive.contents[keyOf(INNER)]).toBeDefined();
  });

  it('switches from a target already set to the Goal’s sanctum once some layout diverts into it', () => {
    const elsewhere = apply(laidOutWith([INNER]), { type: 'target', cell: { q: 1, r: -1 }, at: 0 });
    expect(target.tend(elsewhere, 0).hive.target).toEqual(MERCURY);
  });

  it('otherwise targets the qliphah on the nearest ring it would conquer soonest', () => {
    // The opening layout: no sanctum borders the hive. (1,-1) and (0,1) border
    // Luna on A; a single move puts Sol beside others, and (0,1) is first sorted of the soonest.
    expect(target.tend(laidOutWith([]), 0).hive.target).toEqual({ q: 0, r: 1 });
  });

  it('leaves a target already set alone while no layout diverts into the Goal’s sanctum', () => {
    const targeted = target.tend(laidOutWith([]), 0);
    expect(target.tend(targeted, 0)).toBe(targeted);
  });

  it('targets nothing when no bordering qliphah would take any qi', () => {
    const empty = initialState();
    expect(target.tend(empty, 0)).toBe(empty);
  });
});

describe('the searching player’s targeting past the Abyss (#63)', () => {
  const ALL: Planet[] = ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'];
  /**
   * A Rubedo hive with rings 1 and 2 open (as if conquered), Luna on A and
   * Sol on (0,1), both on ring 1, editing the public state: nothing borders a
   * sealed cell, so nothing diverts into any qliphah as laid out, but Sol
   * moved onto B, routed through Luna, borders ring 3.
   */
  function rimless(): GameState {
    const s = initialState();
    const hive = generateHive(s.seed, 14, ALL, D(3000), true);
    const cells = { ...hive.cells, ...Object.fromEntries(cellsWithin(2).filter((c) => ring(c) > 0).map((c) => [keyOf(c), { kind: 'open' as const }])) };
    const contents = { [keyOf(A)]: { kind: 'glyph' as const, planet: 'Moon' as const, variety: 'Luna' as const }, '0,1': { kind: 'glyph' as const, planet: 'Sun' as const, variety: 'Sol' as const } };
    return { ...s, swarms: 14, unsealed: ALL, abyssCrossed: true, hive: { ...hive, cells, contents, target: null } };
  }

  it('falls back to the plain player’s one Sol swap or move when nothing diverts as laid out, so a Rubedo hive never stalls', () => {
    const s = rimless();
    const targetable = cellsWithin(5).filter((c) => canTarget(s, c));
    expect(targetable.length).toBeGreaterThan(0);
    expect(targetable.every((c) => !gt(divertedInto(apply(s, { type: 'target', cell: c, at: 0 }), c), 0))).toBe(true);
    const tended = target.tend(s, 0);
    expect(tended.hive.target).not.toBeNull();
    expect(ring(tended.hive.target!)).toBe(3);
    expect(gt(divertedInto(tended, tended.hive.target!), 0)).toBe(true);
    // One Sol moved, nothing else.
    expect(tended.hive.contents[keyOf(A)]).toEqual(s.hive.contents[keyOf(A)]);
    expect(tended.hive.contents['0,1']).toBeUndefined();
    expect(Object.values(tended.hive.contents).filter((c) => c.kind === 'glyph' && c.variety === 'Sol')).toHaveLength(1);
  });
});
