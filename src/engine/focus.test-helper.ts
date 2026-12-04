import { TUNING, type GameState } from './engine';
import { acted, all, focusing, passed } from './scenario.test-helper';

/**
 * Test helper: begins a 25-minute focus session (`minutes` null: untimed) at
 * `at` (ms) on the state's first habit, making a Writing · ☽ habit first if
 * there is none (`focusing`).
 */
export const startFocus = (state: GameState, at: number, minutes: number | null = 25): GameState => focusing(minutes, at)(state);

/**
 * Test helper: begins an untimed session at `at` with the tab hidden, then
 * passes `seconds` of it hidden. A stretch over 30 minutes (the default is
 * just over) is away time: ended or shown, all of it is held for the report.
 */
export const hiddenFocus = (state: GameState, at: number, seconds = TUNING.awayStretch + 10): GameState =>
  all(focusing(null, at), acted({ type: 'hide', at }), passed(seconds))(state);
