/**
 * Multiplicatio (spec 08, #54): the endless post-game once a Stone is made.
 * A derived query, never an arc (ADR 0006): each Stone made multiplies the qi
 * every source emits (ADR 0007). Pure.
 */
import { add, div, mul, ONE, pow, type Num } from './num';
import { TUNING } from './tuning';
import type { GameState } from './state';
import { stoneMade } from './progress';

/** `n(n+1)/2` in `Num`, so a count of Stones whose triangle passes e308 stays finite. */
export const triangle = (n: number): Num => div(mul(n, add(n, 1)), 2);

/** Multiplicatio (#54): the Stones made, and the multiplier they give every source's emission. */
export interface Multiplicatio {
  readonly made: number;
  readonly multiplier: Num;
}

/**
 * Multiplicatio, derived from the Stones made: completion k multiplies the qi
 * every source emits by `TUNING.stone.multiplier^k`, so after n Stones by
 * `multiplier^(n(n+1)/2)` (ADR 0007). ×1 before the first. Not an arc.
 */
export const multiplicatio = (state: Pick<GameState, 'stonesMade'>): Multiplicatio => ({
  made: state.stonesMade,
  multiplier: stoneMade(state) ? pow(TUNING.stone.multiplier, triangle(state.stonesMade)) : ONE,
});
