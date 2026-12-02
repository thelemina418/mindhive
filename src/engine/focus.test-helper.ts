import { advance, apply, TUNING, type GameState } from './engine';

/**
 * Test helper: begins a 25-minute focus session (`minutes` null: untimed) at
 * `at` (ms) on the state's first habit, making a Writing · ☽ habit first if
 * there is none.
 */
export function startFocus(state: GameState, at: number, minutes: number | null = 25): GameState {
  const s = state.habits.length ? state : apply(state, { type: 'createHabit', name: 'Writing', planet: 'Moon', at });
  return apply(s, { type: 'beginFocus', habit: s.habits[0]!.id, minutes, at });
}

/**
 * Test helper: begins an untimed session at `at` with the tab hidden, then
 * passes `seconds` of it hidden. A stretch over 30 minutes (the default is
 * just over) is away time: ended or shown, all of it is held for the report.
 */
export function hiddenFocus(state: GameState, at: number, seconds = TUNING.awayStretch + 10): GameState {
  return advance(apply(startFocus(state, at, null), { type: 'hide', at }), seconds, 'focus');
}
