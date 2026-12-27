/**
 * The rates the breather and the achievements (spec 08) set underneath the
 * hive's rules, read by `play` and every readout alike, so readouts equal
 * play. Pure.
 */
import { achievementFactor, type DeedsOf } from './achievements';
import { TUNING } from './tuning';
import type { GameState } from './state';

/** The breather's rate: the hive plays × `TUNING.breather`, the same every breather. */
export const breatherRate = (): number => TUNING.breather;

/** `seconds` of the hive's play in real seconds: a breather passes them × its rate. */
export const realSeconds = (state: Pick<GameState, 'session'>, seconds: number): number => (state.session.mode === 'breather' ? seconds / breatherRate() : seconds);

/** The real seconds to what comes `steps` of the hive's whole seconds from the last one it played, less the part of the next already carried: every time ahead the player reads. */
export const secondsAhead = (state: Pick<GameState, 'session' | 'hive'>, steps: number): number => realSeconds(state, Math.max(0, steps - state.hive.carry / 1000));

/** The shell's husks' pace against the hive's played seconds: ÷ Corona's and Examen's factor during a breather; 1 otherwise. */
export const huskPace = (state: DeedsOf & Pick<GameState, 'session'>): number => (state.session.mode === 'breather' ? 1 / achievementFactor(state, 'breathers') : 1);

/** What the achievements make of the honey workers make: Iterum's on every cell, Opus's on a deposit's (yield ×4 and ×8). */
export interface Harvesting {
  readonly harvest: number;
  readonly deposits: number;
}

/** The harvest's factors now. */
export const harvesting = (state: DeedsOf): Harvesting => ({ harvest: achievementFactor(state, 'harvest'), deposits: achievementFactor(state, 'deposits') });
