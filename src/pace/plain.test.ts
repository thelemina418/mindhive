import { describe, expect, it } from 'vitest';
import { PLAYERS } from './registry';
import { runPace, type TendingMove } from './run';
import { apply, arcOf, canSwarm, GOALS, generateHive, hexOf, initialState, keyOf, neighbours, ring, type GameState, type Hex, type Planet } from '../engine/engine';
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

  it('lays out an empty hive with more allowance than cells the same way, as a swarm founds one', () => {
    // A hive after a swarm: planet levels are kept, so ☉ 3 and ☽ 2 glyphs for A and B.
    const refounded = hiveWith([], { Sun: 3, Moon: 2 });
    expect(place.tend(refounded, 0).hive.contents).toEqual({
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

  it('places any other glyph, among the joined free cells nearest the Heart, where it adds the most touching pairs (spec 15)', () => {
    // Luna on A, Sol on (2,-1). Of the two free ring-1 cells, Hermes on (0,1) touches Luna only (Resh);
    // on (1,-1), later in cellsWithin order, it touches both (Resh and Ayin).
    const NW_OF_A = { q: 1, r: -1 };
    const NE_OF_A = { q: 2, r: -1 };
    const laidOut = [
      { type: 'place' as const, variety: 'Luna' as const, cell: A, at: 0 },
      { type: 'place' as const, variety: 'Sol' as const, cell: NE_OF_A, at: 0 },
    ].reduce(apply, hiveWith([SE, NW_OF_A, NE_OF_A], { Sun: 1, Moon: 1, Mercury: 1 }));
    const placed = place.tend(laidOut, 0).hive.contents;
    expect(placed[keyOf(NW_OF_A)]).toEqual({ kind: 'glyph', planet: 'Mercury', variety: 'Hermes' });
    expect(placed[keyOf(SE)]).toBeUndefined();
  });

  it('places sources before other pieces once the hive has glyphs', () => {
    // Luna on A, Sol on B; (0,1) is open beside the Heart and (0,2) beyond it.
    // The new Sol takes (0,1), the only joined cell, and the Luna goes beyond it.
    const laidOut = [
      { type: 'place' as const, variety: 'Luna' as const, cell: A, at: 0 },
      { type: 'place' as const, variety: 'Sol' as const, cell: B, at: 0 },
    ].reduce(apply, hiveWith([SE, { q: 0, r: 2 }], { Sun: 2, Moon: 2 }));
    const placed = place.tend(laidOut, 0).hive.contents;
    expect(placed[keyOf(SE)]).toEqual({ kind: 'glyph', planet: 'Sun', variety: 'Sol' });
    expect(placed['0,2']).toEqual({ kind: 'glyph', planet: 'Moon', variety: 'Luna' });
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
/** The first seed's ☿ sanctum, on a ring-2 edge cell, and one of the two ring-1 cells between it and the Heart. */
const MERCURY = { q: -1, r: 2 };
const INNER = { q: -1, r: 1 };

describe('the plain player’s targeting', () => {
  it('targets the sanctum the Goal names once it can be targeted', () => {
    // (-1,1) open with Sol on it: ☿ borders the hive, and so do ring-1 qliphoth with far less resistance.
    const solInside = apply(hiveWith([INNER], { Sun: 1 }), { type: 'place', variety: 'Sol', cell: INNER, at: 0 });
    expect(target.tend(solInside, 0).hive.target).toEqual(MERCURY);
  });

  it('passes over the Goal’s sanctum when nothing diverts into it and no Sol swap or move fixes that', () => {
    // Luna on (-1,1) with no source behind it carries no qi, and there is no Sol to bring beside ☿.
    const lunaInside = apply(hiveWith([INNER], { Moon: 1 }), { type: 'place', variety: 'Luna', cell: INNER, at: 0 });
    const tended = target.tend(lunaInside, 0);
    expect(tended.hive.target).toBeNull();
    expect(tended.hive.contents).toEqual(lunaInside.hive.contents);
  });

  it('swaps a Sol with a Luna beside the Goal’s sanctum when that Luna has no qi behind it', () => {
    // Luna on (-1,1), beside ☿, emits nothing; Sol on A feeds the Heart directly.
    const laidOut = [
      { type: 'place' as const, variety: 'Luna' as const, cell: INNER, at: 0 },
      { type: 'place' as const, variety: 'Sol' as const, cell: A, at: 0 },
    ].reduce(apply, hiveWith([INNER], { Sun: 1, Moon: 1 }));
    const tended = target.tend(laidOut, 0);
    expect(tended.hive.target).toEqual(MERCURY);
    expect(tended.hive.contents).toEqual({
      '-1,1': { kind: 'glyph', planet: 'Sun', variety: 'Sol' },
      '1,0': { kind: 'glyph', planet: 'Moon', variety: 'Luna' },
    });
  });

  it('otherwise targets on the nearest ring the qliphah nearest that sanctum, passing over those nothing diverts into', () => {
    // Sol on B, Luna on A. Of ring 1, (-1,1) and (0,1) border ☿, equal in
    // resistance; (-1,1) borders no glyph and has no open cell beside it for a
    // Sol, and (0,1) borders Luna on A.
    const laidOut = place.tend(initialState(), 0);
    expect(target.tend(laidOut, 0).hive.target).toEqual(SE);
  });

  it('when nothing diverts into the one it wants, moves a Sol onto the free open cell beside it', () => {
    // ☿ borders the open, empty (-1,1); the Sol on B is moved there, beside the Heart.
    const laidOut = [
      { type: 'place' as const, variety: 'Luna' as const, cell: A, at: 0 },
      { type: 'place' as const, variety: 'Sol' as const, cell: B, at: 0 },
    ].reduce(apply, hiveWith([INNER], { Sun: 1, Moon: 1 }));
    const targeted = target.tend(laidOut, 0);
    expect(targeted.hive.target).toEqual(MERCURY);
    expect(targeted.hive.contents).toEqual({
      '-1,1': { kind: 'glyph', planet: 'Sun', variety: 'Sol' },
      '1,0': { kind: 'glyph', planet: 'Moon', variety: 'Luna' },
    });
  });

  it('keeps a target already set that something diverts into, unless the Goal’s sanctum can now be targeted', () => {
    const targeted = target.tend(place.tend(initialState(), 0), 0);
    expect(target.tend(targeted, 0)).toBe(targeted);
    const solInside = apply(hiveWith([INNER], { Sun: 1 }), { type: 'place', variety: 'Sol', cell: INNER, at: 0 });
    const elsewhere = apply(solInside, { type: 'target', cell: { q: 1, r: -1 }, at: 0 });
    expect(target.tend(elsewhere, 0).hive.target).toEqual(MERCURY);
  });

  it('drops a target nothing diverts into for one something does', () => {
    // Sol on B, Luna on A; (-1,0) borders the Heart but no glyph, so nothing diverts into it.
    const laidOut = place.tend(initialState(), 0);
    const idle = apply(laidOut, { type: 'target', cell: { q: -1, r: 0 }, at: 0 });
    expect(idle.hive.target).toEqual({ q: -1, r: 0 });
    expect(target.tend(idle, 0).hive.target).toEqual(SE);
  });

  describe('in Albedo, a hive that can swarm', () => {
    /**
     * A hive with ☿ and ♀ unsealed; a ring-2 cell beside ♂ and a ring-1 cell
     * inside it opened, Sol on the ring-2 one and Luna carrying its qi to the
     * Heart; the ♂ sanctum's resistance set to `resistance`.
     */
    const besideMars = (resistance: number) => {
      const s0 = initialState();
      const unsealed: Planet[] = ['Mercury', 'Venus'];
      const hive = generateHive(s0.seed, 1, unsealed);
      const mars = hexOf(hive.sanctums.Mars!);
      const two = neighbours(mars).find((n) => ring(n) === 2)!;
      const one = neighbours(two).find((n) => ring(n) === 1)!;
      const cells = {
        ...hive.cells,
        [keyOf(two)]: { kind: 'open' as const },
        [keyOf(one)]: { kind: 'open' as const },
        [keyOf(mars)]: { kind: 'sealed' as const, sanctum: 'Mars' as const, lock: null, resistance: D(resistance) },
      };
      const state = [
        { type: 'place' as const, variety: 'Sol' as const, cell: two, at: 0 },
        { type: 'place' as const, variety: 'Luna' as const, cell: one, at: 0 },
      ].reduce(apply, { ...s0, swarms: 1, unsealed, hive: { ...hive, cells } });
      return { state, mars };
    };

    it('targets the ♂ sanctum the Goal names when the coming focus session would finish it', () => {
      const { state, mars } = besideMars(1);
      expect(canSwarm(state)).toBe(true);
      expect(target.tend(state, 0).hive.target).toEqual(mars);
    });

    it('passes over a ♂ sanctum the coming focus session would not finish, for a qliphah nearer the Heart', () => {
      const { state, mars } = besideMars(1e12);
      const targeted = target.tend(state, 0).hive.target!;
      expect(targeted).not.toEqual(mars);
      expect(ring(targeted)).toBe(1);
    });

    it('does not keep such a sanctum as its target, as the hive picks it after a conquest, while a nearer qliphah is left', () => {
      const { state, mars } = besideMars(1e12);
      const picked = apply(state, { type: 'target', cell: mars, at: 0 });
      expect(picked.hive.target).toEqual(mars);
      expect(ring(target.tend(picked, 0).hive.target!)).toBe(1);
    });

    it('keeps a sanctum target the coming focus session would finish', () => {
      const { state, mars } = besideMars(1);
      const picked = apply(state, { type: 'target', cell: mars, at: 0 });
      expect(target.tend(picked, 0)).toBe(picked);
    });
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

  /**
   * Runs the plain player on `seed` for 15h, recording the state before and
   * after each of its tending moves (buying, placing, targeting), so a piece
   * placed in a tending can be told from one the targeting move swaps.
   */
  function tendings(seed: number): Tending[] {
    const seen: Tending[] = [];
    const watched = PLAYERS.plain.map(
      (m): TendingMove => ({
        id: m.id,
        tend: (before, at) => {
          const after = m.tend(before, at);
          seen.push({ before, after });
          return after;
        },
      }),
    );
    runPace({ hours: 15, milestones: [], player: watched, seed });
    return seen;
  }

  const isSol = (c: GameState['hive']['contents'][string] | undefined) => c?.kind === 'glyph' && c.variety === 'Sol';
  const sameContent = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

  /**
   * Whether a tending move made at most the one Sol rearrangement: one Sol
   * brought onto a cell beside the target, either moved onto a cell that was
   * empty or swapped with the piece that was there, which takes the Sol's
   * old cell.
   */
  function onlyTheSolMove({ before, after }: Tending): boolean {
    const moved = displaced(before, after);
    if (moved.length === 0) return true;
    const target = after.hive.target;
    const sol = moved.find(([, c]) => isSol(c));
    if (!target || !sol || moved.length > 2) return false;
    const beside = new Set(neighbours(target).map(keyOf));
    const other = moved.find(([k]) => k !== sol[0]);
    if (other) {
      const [to, piece] = other;
      return beside.has(to) && !isSol(piece) && isSol(after.hive.contents[to]) && sameContent(after.hive.contents[sol[0]], piece);
    }
    return !after.hive.contents[sol[0]] && [...beside].some((k) => !before.hive.contents[k] && isSol(after.hive.contents[k]));
  }

  it.each([1, 4, 5, 7, 42])('never swaps or moves a piece except the one Sol move, over 15h on seed %i', (seed) => {
    expect(tendings(seed).filter((t) => !onlyTheSolMove(t))).toEqual([]);
  });

  it('counts the Sol move and the Sol swap, and nothing else, as a rearrangement', () => {
    const before = [
      { type: 'place' as const, variety: 'Luna' as const, cell: A, at: 0 },
      { type: 'place' as const, variety: 'Sol' as const, cell: B, at: 0 },
    ].reduce(apply, hiveWith([INNER], { Sun: 1, Moon: 1 }));
    const after = PLAYERS.plain.reduce((s, m) => m.tend(s, 0), before);
    expect(displaced(before, after).map(([k]) => hexOf(k))).toEqual([B]);
    expect(onlyTheSolMove({ before, after })).toBe(true);
    // A Sol swapped with the Luna beside the target is the Sol swap.
    const lunaInside = [
      { type: 'place' as const, variety: 'Luna' as const, cell: INNER, at: 0 },
      { type: 'place' as const, variety: 'Sol' as const, cell: A, at: 0 },
    ].reduce(apply, hiveWith([INNER], { Sun: 1, Moon: 1 }));
    const solSwapped = PLAYERS.plain.reduce((s, m) => m.tend(s, 0), lunaInside);
    expect(displaced(lunaInside, solSwapped).map(([k]) => hexOf(k)).sort((a, b) => a.q - b.q)).toEqual([INNER, A]);
    expect(onlyTheSolMove({ before: lunaInside, after: solSwapped })).toBe(true);
    // A swap of Sol and Luna away from the target is not.
    const swapped = apply(apply(before, { type: 'target', cell: { q: 0, r: -1 }, at: 0 }), { type: 'swap', a: A, b: B, at: 0 });
    expect(onlyTheSolMove({ before, after: swapped })).toBe(false);
  });
});

describe('the plain player and the opening’s Goal (spec 12)', () => {
  it('routes a Sol through ☽ at every Nigredo tending, once a Sol reaches the Heart', () => {
    const item = (id: string) => GOALS.Nigredo.find((g) => g.id === id)!.done;
    const seen: { placed: boolean; throughLuna: boolean }[] = [];
    const spy: TendingMove = {
      id: 'spy',
      tend: (s) => {
        if (arcOf(s) === 'Nigredo') seen.push({ placed: item('place-sol')(s), throughLuna: item('route-through-luna')(s) });
        return s;
      },
    };
    runPace({ hours: 10, milestones: [], player: [...PLAYERS.plain, spy] });
    expect(seen.length).toBeGreaterThan(0);
    expect(seen.filter((t) => t.placed && !t.throughLuna)).toEqual([]);
    expect(seen.every((t) => t.placed)).toBe(true);
  });
});
