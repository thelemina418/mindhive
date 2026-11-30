import { apply, type GameState } from './engine';

/**
 * Test helper: begins a 25-minute focus session at `at` (ms) on the state's
 * first habit, making a Writing · ☉ habit first if there is none.
 */
export function startFocus(state: GameState, at: number, minutes = 25): GameState {
  const s = state.habits.length ? state : apply(state, { type: 'createHabit', name: 'Writing', planet: 'Sun', at });
  return apply(s, { type: 'beginFocus', habit: s.habits[0]!.id, minutes, at });
}
