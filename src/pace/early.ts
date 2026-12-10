/**
 * The early level (spec 05, Pace targets; #321): at the end of the first
 * ~30-minute session of every attempt, on every shell, the honey covers at
 * least one strength level. The plain player's sessions are 50 minutes, so
 * the runner reads its honey 30 credited minutes into each attempt, in its
 * first session, before anything is bought: what a player who stopped there
 * would have to spend.
 */
import { strengthReadout, type GameState } from '../engine/engine';
import { toNumber } from '../engine/num';

/** The credited minutes into an attempt the honey is read at: the end of a first ~30-minute session. */
export const FIRST_LEVEL_MINUTES = 30;

/** The honey 30 credited minutes into an attempt, and the cheapest strength level's price then (an allowance point is not a level). */
export interface Early {
  readonly honey: number;
  readonly price: number;
}

/** `state`'s honey and the cheapest level's price. */
export const readEarly = (state: GameState): Early => ({
  honey: Math.floor(toNumber(state.honey)),
  price: Math.min(...strengthReadout(state).kinds.map((k) => k.price)),
});

/** Whether an attempt's early reading misses: the honey short of every level. An attempt that ended before the reading isn't judged. */
export const earlyMissed = (early: Early | undefined): boolean => early !== undefined && early.honey < early.price;

/** `1 812 of 1 750`, marked when short; `—` when not read. */
export const earlyWords = (early: Early | undefined): string => (early === undefined ? '—' : `${early.honey} of ${early.price}${earlyMissed(early) ? ' ✗' : ''}`);
