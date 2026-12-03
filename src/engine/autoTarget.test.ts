import { describe, expect, it } from 'vitest';
import { apply, initialState, type Action, type GameState, type Hex } from './engine';
import { startFocus } from './focus.test-helper';

const A: Hex = { q: 1, r: 0 };
const B: Hex = { q: 2, r: 0 };
/** The ring-1 qliphah the hive picks for Sol on B and Luna on A: all ring-1 qliphoth tie at 1000, so the first in `cellsWithin` order. */
const PICKED: Hex = { q: 0, r: 1 };
/** A ring-1 qliphah beside the Heart only, which no glyph on A or B reaches. */
const BESIDE_HEART: Hex = { q: -1, r: 0 };

const run = (s: GameState, ...actions: Action[]): GameState => actions.reduce(apply, s);
const place = (variety: 'Sol' | 'Luna', cell: Hex): Action => ({ type: 'place', variety, cell, at: 0 });
const target = (cell: Hex): Action => ({ type: 'target', cell, at: 0 });
/** Sol on B feeding Luna on A, which borders ring-1 qliphoth. */
const fed = (): GameState => run(initialState(), place('Sol', B), place('Luna', A));
/** `state` with its target dropped, as no action now can. */
const untargeted = (state: GameState): GameState => ({ ...state, hive: { ...state.hive, target: null } });

describe('the hive always has a target', () => {
  it('has no target on a founded hive with no glyphs', () => {
    expect(initialState().hive.target).toBeNull();
  });

  it('targets nothing while no glyph would divert: a lone Sol on B borders no mapped qliphah', () => {
    expect(run(initialState(), place('Sol', B)).hive.target).toBeNull();
  });

  it('targets a qualifying qliphah once a glyph is placed beside it', () => {
    expect(fed().hive.target).toEqual(PICKED);
  });

  it('keeps a target the player chose through placements, moves and removals', () => {
    const chosen = run(initialState(), target(BESIDE_HEART), place('Sol', B), place('Luna', A));
    expect(chosen.hive.target).toEqual(BESIDE_HEART);
    const moved = run(chosen, { type: 'move', from: A, to: { q: 0, r: -1 }, at: 0 }, { type: 'remove', cell: B, at: 0 });
    expect(moved.hive.target).toEqual(BESIDE_HEART);
  });

  it('re-chooses on a move or removal when there is no target', () => {
    const none = untargeted(fed());
    expect(apply(none, { type: 'remove', cell: B, at: 0 }).hive.target).toBeNull();
    const swapped = apply(none, { type: 'swap', a: A, b: B, at: 0 });
    expect(swapped.hive.target).not.toBeNull();
  });

  it('targets one first when focus begins with no target', () => {
    const begun = startFocus(untargeted(fed()), 0);
    expect(begun.session.mode).toBe('focus');
    expect(begun.hive.target).toEqual(PICKED);
  });

  it('targets one first when a breather begins with no target', () => {
    const taken = apply({ ...untargeted(fed()), banked: 5 }, { type: 'takeBreather', at: 0 });
    expect(taken.session.mode).toBe('breather');
    expect(taken.hive.target).toEqual(PICKED);
  });

  it('leaves the very same state when focus is refused', () => {
    const s = apply(untargeted(fed()), { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 });
    expect(apply(s, { type: 'beginFocus', habit: s.habits[0]!.id, minutes: -1, at: 0 })).toBe(s);
  });
});
