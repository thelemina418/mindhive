import { describe, expect, it } from 'vitest';
import { advance, apply, initialState, keyOf, nextAutoTarget, type Action, type GameState, type Hex } from './engine';
import { D } from './num';
import { startFocus } from './focus.test-helper';

/** The first hive's open ring-1 cell, where a Sol goes. */
const A: Hex = { q: 1, r: 0 };
/** The first hive's open ring-2 cell, beyond A. */
const B: Hex = { q: 2, r: 0 };
/** Ring-1 qliphoth beside A. */
const BESIDE_A: Hex = { q: 1, r: -1 };
const BELOW_A: Hex = { q: 0, r: 1 };
/** Ring-2 qliphah beside A. */
const OUTER: Hex = { q: 1, r: 1 };
/** The Air-locked ring-2 qliphah beside A. */
const LOCKED: Hex = { q: 2, r: -1 };
/** A ring-1 qliphah beside the Heart and no glyph. */
const BESIDE_HEART: Hex = { q: -1, r: 0 };

const run = (s: GameState, ...actions: Action[]): GameState => actions.reduce(apply, s);
const place = (variety: 'Sol' | 'Luna', cell: Hex): Action => ({ type: 'place', variety, cell, at: 0 });
const target = (cell: Hex): Action => ({ type: 'target', cell, at: 0 });

/** `state` with each listed qliphah's resistance set, keeping its lock and sanctum. */
function resisting(state: GameState, resistances: [Hex, number][]): GameState {
  const cells = { ...state.hive.cells };
  for (const [c, r] of resistances) {
    const at = cells[keyOf(c)]!;
    if (at.kind !== 'sealed') throw new Error(`${keyOf(c)} is not a qliphah`);
    cells[keyOf(c)] = { ...at, resistance: D(r) };
  }
  return { ...state, hive: { ...state.hive, cells } };
}

/** The first hive in `arc`: Sol on A targeting BESIDE_A, which a second of focus conquers. */
function aboutToConquer(swarms: number): GameState {
  const s = resisting({ ...initialState(), swarms }, [[BESIDE_A, 0.001]]);
  return run(s, place('Sol', A), target(BESIDE_A));
}

/** One second of visible focus. */
const conquering = (s: GameState): GameState => advance(startFocus(s, 0), 1, 'focus');

describe('automated targeting', () => {
  it('targets the qualifying qliphah with the least resistance left after a conquest in Albedo', () => {
    // OUTER has the most resistance but the least left.
    const s = { ...resisting(aboutToConquer(1), [[OUTER, 18000]]), absorbed: { [keyOf(OUTER)]: D(17500) } };
    const after = conquering(s);
    expect(after.hive.conquered).toEqual([keyOf(BESIDE_A)]);
    expect(after.hive.target).toEqual(OUTER);
  });

  it('targets the least resistance left after a conquest mid-focus in Nigredo too', () => {
    const s = { ...resisting(aboutToConquer(0), [[OUTER, 30]]), absorbed: { [keyOf(OUTER)]: D(20) } };
    const after = conquering(s);
    expect(after.hive.conquered).toEqual([keyOf(BESIDE_A)]);
    expect(after.hive.target).toEqual(OUTER);
    expect(after.session.mode).toBe('focus');
  });

  it('leaves the target empty after a conquest in Nigredo when nothing would divert into a qliphah', () => {
    // Only the Air-locked qliphah still borders A's Sol, and raw qi doesn't go into it.
    const s = aboutToConquer(0);
    const cells = { ...s.hive.cells, [keyOf(BELOW_A)]: { kind: 'open' }, [keyOf(OUTER)]: { kind: 'open' } } as const;
    const after = conquering({ ...s, hive: { ...s.hive, cells } });
    expect(after.hive.conquered).toEqual([keyOf(BESIDE_A)]);
    expect(after.hive.target).toBeNull();
  });

  it('skips a qliphah nothing would divert into: a locked one with no matching tint, one beside no glyph', () => {
    // Raw qi from Sol: the Air-locked one takes none, and nothing borders BESIDE_HEART.
    const s = resisting(aboutToConquer(1), [[LOCKED, 1], [BESIDE_HEART, 1], [OUTER, 50]]);
    expect(conquering(s).hive.target).toEqual(OUTER);
  });

  it('picks a locked qliphah when a glyph of its tint borders it', () => {
    // Sol's qi leaves Hermes on A tinted Air, beside the Air-locked qliphah.
    const s = resisting({ ...initialState(), swarms: 1 }, [[LOCKED, 1]]);
    const glyph = (variety: 'Sol' | 'Hermes') => ({ kind: 'glyph', planet: variety === 'Sol' ? 'Sun' : 'Mercury', variety }) as const;
    const tinted: GameState = { ...s, hive: { ...s.hive, contents: { [keyOf(B)]: glyph('Sol'), [keyOf(A)]: glyph('Hermes') } } };
    expect(nextAutoTarget(tinted)).toEqual(LOCKED);
  });

  it('breaks a tie by cell order', () => {
    // BELOW_A (0,1) and OUTER (1,1) both have 50 left; ring 1 comes first.
    const s = resisting(aboutToConquer(1), [[BELOW_A, 50], [OUTER, 50]]);
    expect(conquering(s).hive.target).toEqual(BELOW_A);
  });

  it('leaves the target empty when nothing qualifies', () => {
    const s = run({ ...initialState(), swarms: 1 }, place('Luna', A));
    expect(nextAutoTarget(s)).toBeNull();
  });

  it('keeps a target the player chose in tending until it is conquered', () => {
    const picked = conquering(resisting(aboutToConquer(1), [[BELOW_A, 50], [OUTER, 18000]]));
    expect(picked.hive.target).toEqual(BELOW_A);
    const tending = apply(picked, { type: 'endFocus', at: 1000 });
    const overridden = apply(tending, target(OUTER));
    expect(overridden.hive.target).toEqual(OUTER);
    const later = advance(startFocus(apply(overridden, { type: 'dismiss', at: 1000 }), 1000), 10, 'focus');
    expect(later.hive.conquered).toEqual([keyOf(BESIDE_A)]);
    expect(later.hive.target).toEqual(OUTER);
  });

  describe('in hidden focus', () => {
    /** BESIDE_A conquered by hidden focus, ended with the report owed. */
    function owing(): GameState {
      const s = apply(startFocus(resisting(aboutToConquer(1), [[OUTER, 50]]), 0), { type: 'hide', at: 0 });
      return apply(advance(s, 10, 'focus'), { type: 'endFocus', at: 10_000 });
    }
    const answer = (s: GameState, working: boolean) => apply(s, { type: 'answerHonesty', working, at: 10_000 });

    it('picks nothing while the report is owed', () => {
      const s = owing();
      expect(s.hive.conquered).toEqual([]);
      expect(s.hive.target).toEqual(BESIDE_A);
    });

    it('picks the next target when the report is answered Working', () => {
      const working = answer(owing(), true);
      expect(working.hive.conquered).toEqual([keyOf(BESIDE_A)]);
      expect(working.hive.target).toEqual(OUTER);
    });

    it('drops the pick with the diversion on Not working', () => {
      const dropped = answer(owing(), false);
      expect(dropped.hive.conquered).toEqual([]);
      expect(dropped.hive.target).toEqual(BESIDE_A);
    });
  });
});
