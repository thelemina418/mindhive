/**
 * Where the hive plays itself out: every second of credited focus and of a
 * breather passes through `play`, and held away time only once the honesty
 * report credits it. Nothing plays yet; the shell's simulation (spec 02)
 * plays here. Pure.
 */
import type { GameState } from './state';

/** The hive played for `seconds` of simulated time. */
export const play = (state: GameState, _seconds: number): GameState => state;
