import { describe, expect, it } from 'vitest';
import { PLAYERS } from './registry';
import { runPace, type Strategy } from './run';
import { apply, hexOf, initialState, keyOf, neighbours, type GameState, type Hex, type Planet } from '../engine/engine';
import { D } from '../engine/num';

const move = (id: string) => PLAYERS.plain.find((s) => s.id === id)!;
const place = move('place-on-joined-cells');

/** The first hive with `cells` open (as if conquered) and the base allowance set to `planets`, editing only the hive. */
function hiveWith(cells: Hex[], planets: Partial<Record<Planet, number>>, state: GameState = initialState()): GameState {
  const open = Object.fromEntries(cells.map((c) => [keyOf(c), { kind: 'open' as const }]));
  return {
    ...state,
    hive: { ...state.hive, cells: { ...state.hive.cells, ...open }, allowance: { ...state.hive.allowance, planets } },
  };
}

const A = { q: 1, r: 0 };
const B = { q: 2, r: 0 };
const SE = { q: 0, r: 1 };

describe('the plain player’s placement', () => {
  it('lays out the empty opening hive as the tutorial shows: Sol on B, Luna on A', () => {
    expect(place.tend(initialState(), 0).hive.contents).toEqual({
      '2,0': { kind: 'glyph', planet: 'Sun', variety: 'Sol' },
      '1,0': { kind: 'glyph', planet: 'Moon', variety: 'Luna' },
    });
  });

  it('places a source on the joined free cell with the longest chain to the Heart', () => {
    // Luna on A: B is two steps from the Heart through A, (0,1) one.
    const lunaOnA = apply(hiveWith([SE], { Sun: 1, Moon: 1 }), { type: 'place', variety: 'Luna', cell: A, at: 0 });
    expect(place.tend(lunaOnA, 0).hive.contents[keyOf(B)]).toEqual({ kind: 'glyph', planet: 'Sun', variety: 'Sol' });
  });

  it('places any other glyph on the joined free cell nearest the Heart', () => {
    const lunaOnA = apply(hiveWith([SE], { Moon: 2 }), { type: 'place', variety: 'Luna', cell: A, at: 0 });
    expect(place.tend(lunaOnA, 0).hive.contents[keyOf(SE)]).toEqual({ kind: 'glyph', planet: 'Moon', variety: 'Luna' });
  });

  it('places a Conduit like a non-source glyph', () => {
    const start = initialState();
    const state = { ...start, hive: { ...start.hive, allowance: { planets: { Sun: 1 }, sigils: { Conduit: 1 } } } };
    expect(place.tend(state, 0).hive.contents).toEqual({
      '2,0': { kind: 'glyph', planet: 'Sun', variety: 'Sol' },
      '1,0': { kind: 'sigil', sigil: 'Conduit' },
    });
  });

  it('leaves a glyph unplaced when no free cell is joined to the Heart', () => {
    // B alone is free, and nothing on A joins it to the Heart.
    const state = hiveWith([], { Sun: 1 });
    const sealedA = { kind: 'sealed' as const, sanctum: null, resistance: D(1000), lock: null };
    const bOnly = { ...state, hive: { ...state.hive, cells: { ...state.hive.cells, [keyOf(A)]: sealedA } } };
    expect(place.tend(bOnly, 0)).toBe(bOnly);
  });

  it('changes nothing once the allowance is all placed', () => {
    const placed = place.tend(initialState(), 0);
    expect(place.tend(placed, 0)).toBe(placed);
  });
});

const target = move('target-toward-goal-sanctum');
/** The first seed's ☿ sanctum, and the ring-1 cell between it and the Heart. */
const MERCURY = { q: 0, r: -2 };
const INNER = { q: 0, r: -1 };

describe('the plain player’s targeting', () => {
  it('targets the sanctum the Goal names once it can be targeted', () => {
    // (0,-1) open with Sol on it: ☿ borders the hive, and so do ring-1 qliphoth with far less resistance.
    const solInside = apply(hiveWith([INNER], { Sun: 1 }), { type: 'place', variety: 'Sol', cell: INNER, at: 0 });
    expect(target.tend(solInside, 0).hive.target).toEqual(MERCURY);
  });

  it('does not pass over the Goal’s sanctum when nothing diverts into it and no Sol can move beside it', () => {
    // Luna on (0,-1) with no source behind it carries no qi, and ☿ has no free open cell beside it.
    const lunaInside = apply(hiveWith([INNER], { Sun: 1, Moon: 1 }), { type: 'place', variety: 'Luna', cell: INNER, at: 0 });
    const targeted = target.tend(lunaInside, 0);
    expect(targeted.hive.target).toEqual(MERCURY);
    expect(targeted.hive.contents).toEqual(lunaInside.hive.contents);
  });

  it('otherwise targets on the nearest ring the qliphah nearest that sanctum, passing over those nothing diverts into', () => {
    // Sol on B, Luna on A. Of ring 1, (0,-1) is nearest ☿ but borders no glyph
    // and has no open cell beside it for a Sol; (-1,0) and (1,-1) are next,
    // equal in resistance, and only (1,-1) borders a glyph (Luna on A).
    const laidOut = place.tend(initialState(), 0);
    expect(target.tend(laidOut, 0).hive.target).toEqual({ q: 1, r: -1 });
  });

  it('when nothing diverts into the one it wants, moves the nearest Sol onto an open cell beside it', () => {
    // ☿ borders the open, empty (0,-1); the Sol on B is moved there, beside the Heart.
    const laidOut = [
      { type: 'place' as const, variety: 'Luna' as const, cell: A, at: 0 },
      { type: 'place' as const, variety: 'Sol' as const, cell: B, at: 0 },
    ].reduce(apply, hiveWith([INNER], { Sun: 1, Moon: 1 }));
    const targeted = target.tend(laidOut, 0);
    expect(targeted.hive.target).toEqual(MERCURY);
    expect(targeted.hive.contents).toEqual({
      '0,-1': { kind: 'glyph', planet: 'Sun', variety: 'Sol' },
      '1,0': { kind: 'glyph', planet: 'Moon', variety: 'Luna' },
    });
  });

  it('keeps a target already set, unless the Goal’s sanctum can now be targeted', () => {
    const targeted = target.tend(place.tend(initialState(), 0), 0);
    expect(target.tend(targeted, 0)).toBe(targeted);
    const solInside = apply(hiveWith([INNER], { Sun: 1 }), { type: 'place', variety: 'Sol', cell: INNER, at: 0 });
    const elsewhere = apply(solInside, { type: 'target', cell: { q: 1, r: -1 }, at: 0 });
    expect(target.tend(elsewhere, 0).hive.target).toEqual(MERCURY);
  });

  it('targets nothing when nothing diverts into any qliphah', () => {
    const empty = initialState();
    expect(target.tend(empty, 0)).toBe(empty);
  });
});

describe('the plain player’s rearranging', () => {
  /** The pieces a tending took off their cells: every occupied cell before whose content is not the same after. */
  const displaced = (before: GameState, after: GameState) =>
    Object.entries(before.hive.contents).filter(([k, c]) => JSON.stringify(after.hive.contents[k]) !== JSON.stringify(c));

  interface Tending {
    readonly before: GameState;
    readonly after: GameState;
  }

  /** Runs the plain player on `seed` for 15h, recording the state before and after each tending. */
  function tendings(seed: number): Tending[] {
    const seen: Tending[] = [];
    const watched: Strategy = {
      id: 'watched',
      tend: (before, at) => {
        const after = PLAYERS.plain.reduce((s, m) => m.tend(s, at), before);
        seen.push({ before, after });
        return after;
      },
    };
    runPace({ hours: 15, milestones: [], strategies: [watched], seed });
    return seen;
  }

  /** Whether a tending made at most the one Sol move: one Sol off its cell, onto a cell beside the target that was empty before. */
  function onlyTheSolMove({ before, after }: Tending): boolean {
    const moved = displaced(before, after);
    if (moved.length === 0) return true;
    const [, piece] = moved[0]!;
    if (moved.length > 1 || piece.kind !== 'glyph' || piece.variety !== 'Sol' || !after.hive.target) return false;
    return neighbours(after.hive.target).some((n) => {
      const c = after.hive.contents[keyOf(n)];
      return !before.hive.contents[keyOf(n)] && c?.kind === 'glyph' && c.variety === 'Sol';
    });
  }

  it.each([1, 4, 5, 7, 42])('never swaps or moves a piece except the one Sol move, over 15h on seed %i', (seed) => {
    expect(tendings(seed).filter((t) => !onlyTheSolMove(t))).toEqual([]);
  });

  it('counts the Sol move, and nothing else, as a rearrangement', () => {
    const before = [
      { type: 'place' as const, variety: 'Luna' as const, cell: A, at: 0 },
      { type: 'place' as const, variety: 'Sol' as const, cell: B, at: 0 },
    ].reduce(apply, hiveWith([INNER], { Sun: 1, Moon: 1 }));
    const after = PLAYERS.plain.reduce((s, m) => m.tend(s, 0), before);
    expect(displaced(before, after).map(([k]) => hexOf(k))).toEqual([B]);
    expect(onlyTheSolMove({ before, after })).toBe(true);
    // A swap of Sol and Luna is not the Sol move.
    const swapped = apply(before, { type: 'swap', a: A, b: B, at: 0 });
    expect(onlyTheSolMove({ before, after: swapped })).toBe(false);
  });
});
