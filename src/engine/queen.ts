/**
 * The Queen powers (spec 06, Queen powers; Between shells): permanent
 * hive-wide strength bought with royal jelly in any tending (ADR 0027). A
 * power on the hive's rates (Quickening) acts at once; one read at an
 * attempt's start (Fecund, Viaticum, Temenos) acts from the next attempt.
 * What a power costs, whether it may be bought, and what it does are read
 * here, so buying, the swarm, `play` and the readouts share one rule. Pure.
 */
import { gte, sub } from './num';
import { TUNING } from './tuning';
import type { GameState, Queen, QueenPower } from './state';

/** Each power's name, as the panel and the Inspector show it. */
export const POWER_NAMES: Readonly<Record<QueenPower, string>> = { fecund: 'Fecund', viaticum: 'Viaticum', quickening: 'Quickening', temenos: 'Temenos' };

/** The levels a power may reach: Temenos one, the rest without end. */
export const MOST_LEVELS: Readonly<Partial<Record<QueenPower, number>>> = { temenos: 1 };

/** The powers on offer in any tending, in the panel's order (spec 06, Queen powers): the threshold's three, then Temenos, the kit at level 2. */
export const OFFERED: readonly QueenPower[] = ['fecund', 'viaticum', 'quickening', 'temenos'];

/** Whether `power` acts from the next attempt (read at an attempt's start), or at once (on the hive's rates). */
export const fromNext = (power: QueenPower): boolean => power !== 'quickening';

/** Whether `queen` holds every level `power` has: none is left to buy. */
export const fullyHeld = (queen: Queen, power: QueenPower): boolean => queen[power] >= (MOST_LEVELS[power] ?? Infinity);

/** The royal jelly `power`'s next level costs: the threshold's first levels `queen.first`, the same for each; Temenos's one level and every later level `price × growth^level`. */
export const powerPrice = (queen: Queen, power: QueenPower): number => {
  const level = queen[power];
  if (level === 0 && power !== 'temenos') return TUNING.queen.first;
  const { price, growth } = TUNING.queen[power];
  return price * growth ** level;
};

/** Whether `power`'s next level may be bought now: on offer, a level left to hold, and the jelly covers its price. `permits` waits for tending. */
export const mayBuyPower = (state: GameState, power: QueenPower): boolean =>
  OFFERED.includes(power) && !fullyHeld(state.queen, power) && gte(state.jelly, powerPrice(state.queen, power));

/** `state` with `power`'s next level paid for in jelly and held. */
export function buyPower(state: GameState, power: QueenPower): GameState {
  if (!mayBuyPower(state, power)) return state;
  return { ...state, jelly: sub(state.jelly, powerPrice(state.queen, power)), queen: { ...state.queen, [power]: state.queen[power] + 1 } };
}

/** What `queen`'s Quickening multiplies the hatching by: `factor^level`, for good. */
export const quickening = (queen: Queen): number => TUNING.queen.quickening.factor ** queen.quickening;

/** The brood an attempt starts with under `queen`'s Fecund: `brood.start × factor^level`. */
export const startingBrood = (queen: Queen): number => TUNING.brood.start * TUNING.queen.fecund.factor ** queen.fecund;

/** The honey an attempt starts with under `queen`'s Viaticum: `amount × level`. */
export const startingHoney = (queen: Queen): number => TUNING.queen.viaticum.amount * queen.viaticum;
