/**
 * The early level (spec 05, The tended hive: the first tending has something
 * to buy; Pace targets): at the first tending of every attempt, on every
 * shell, the honey covers at least one strength level. The runner reads the
 * plain player's honey as each attempt begins, before it buys anything: what
 * a player would have to spend before the first session. #352 moved the
 * reading here from 30 credited minutes in (#321): in the tended hive the
 * hive spends its own honey in a session (scaffolds, champions, levels).
 */
import { strengthReadout, type GameState } from '../engine/engine';
import { toNumber } from '../engine/num';

/** The honey at an attempt's first tending, and the cheapest strength level's price then (an measure of propolis is not a level). */
export interface Early {
  readonly honey: number;
  readonly price: number;
}

/** `state`'s honey and the cheapest level's price. */
export const readEarly = (state: GameState): Early => ({
  honey: Math.floor(toNumber(state.honey)),
  price: Math.min(...strengthReadout(state).kinds.map((k) => k.price)),
});

/** Whether an attempt's early reading misses: the honey short of every level. */
export const earlyMissed = (early: Early | undefined): boolean => early !== undefined && early.honey < early.price;

/** `1 812 of 1 750`, marked when short; `—` when not read. */
export const earlyWords = (early: Early | undefined): string => (early === undefined ? '—' : `${early.honey} of ${early.price}${earlyMissed(early) ? ' ✗' : ''}`);
