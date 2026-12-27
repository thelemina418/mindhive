/**
 * The breather: taking the banked one, running it (the hive plays
 * at the breather's rate, `breatherRate`) and its end, by itself or early. Breather time is
 * trusted and credits no focus time. Pure.
 */
import { breatherRate } from './rates';
import { play } from './play';
import { reportStart } from './report';
import { session, type BreatherEntry, type GameState } from './state';

/** The length in seconds the banked breather would run if taken now, or null with none banked. */
export const breatherLength = (state: GameState): number | null => state.banked;

/**
 * Takes the banked breather at `at`, with one banked; when it may be taken is
 * `permits`'s (tending, no honesty owed). A report still shown is cleared.
 */
export function takeBreather(state: GameState, at: number): GameState {
  const length = breatherLength(state);
  if (length === null) return state;
  return { ...state, session: session('breather', at, null, null, reportStart(state)), breather: { length, elapsed: 0 }, banked: null, report: null };
}

/** Skips the banked breather: it is forfeited, and tending goes on. */
export function skipBreather(state: GameState): GameState {
  if (state.banked === null) return state;
  return { ...state, banked: null };
}

/**
 * Ends the running breather at `at`, paying only for the time it ran. The
 * result joins the history, and is the report with the hive as it stood
 * when the breather was taken. Outside a breather it changes
 * nothing.
 */
export function endBreather(state: GameState, at: number): GameState {
  const b = state.breather;
  if (state.session.mode !== 'breather' || !b) return state;
  const result: BreatherEntry = { kind: 'breather', at, seconds: b.elapsed };
  const { from, half } = state.session;
  return { ...state, session: session('tending', at), breather: null, report: from ? { ...result, from, ...(half ? { half } : {}) } : result, history: [...state.history, result] };
}

/** Runs the breather for `seconds`: the hive plays at the breather's rate (`breatherRate`, fixed; Corona and Examen slow the shell's husks, `huskPace`). */
export function breathe(state: GameState, seconds: number): GameState {
  const b = state.breather;
  if (!b) return state;
  return { ...play(state, seconds * breatherRate()), breather: { ...b, elapsed: b.elapsed + seconds } };
}
