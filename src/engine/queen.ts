/**
 * The Queen powers (spec 06, Queen powers; Between shells): permanent
 * hive-wide strength bought with royal jelly in any tending (ADR 0027). A
 * power on the hive's rates (Quickening) acts at once; one read at an
 * attempt's start (Fecund, Viaticum) acts from the next attempt.
 * What a power costs, whether it may be bought, and what it does are read
 * here, so buying, the swarm, `play` and the readouts share one rule. Pure.
 */
import { gte, sub } from './num';
import { TUNING } from './tuning';
import type { ShellId } from './shells';
import { attemptBees, type GameState, type Queen, type QueenPower } from './state';

/** Each power's name, as the panel and the Inspector show it. */
export const POWER_NAMES: Readonly<Record<QueenPower, string>> = { fecund: 'Fecund', viaticum: 'Viaticum', quickening: 'Quickening' };

/** The powers on offer in any tending, in the panel's order (spec 06, Queen powers). */
export const OFFERED: readonly QueenPower[] = ['fecund', 'viaticum', 'quickening'];

/** Whether `power` acts from the next attempt (read at an attempt's start), or at once (on the hive's rates). */
export const fromNext = (power: QueenPower): boolean => power !== 'quickening';

/** The royal jelly `power`'s next level costs: the threshold's first levels `queen.first`, the same for each; every later level `price × growth^level`. */
export const powerPrice = (queen: Queen, power: QueenPower): number => {
  const level = queen[power];
  if (level === 0) return TUNING.queen.first;
  const { price, growth } = TUNING.queen[power];
  return price * growth ** level;
};

/** Whether `power`'s next level may be bought now: on offer, and the jelly covers its price. `permits` waits for tending. */
export const mayBuyPower = (state: GameState, power: QueenPower): boolean =>
  OFFERED.includes(power) && gte(state.jelly, powerPrice(state.queen, power));

/** `state` with `power`'s next level paid for in jelly and held. */
export function buyPower(state: GameState, power: QueenPower): GameState {
  if (!mayBuyPower(state, power)) return state;
  return { ...state, jelly: sub(state.jelly, powerPrice(state.queen, power)), queen: { ...state.queen, [power]: state.queen[power] + 1 } };
}

/** What `queen`'s Quickening multiplies the hatching by: `factor^level`, for good. */
export const quickening = (queen: Queen): number => TUNING.queen.quickening.factor ** queen.quickening;

/** The brood an attempt on `shell` starts with under `queen`'s Fecund: the shell's (`attemptBees`) × `factor^level`. */
export const startingBrood = (queen: Queen, shell: ShellId): number => attemptBees(shell) * TUNING.queen.fecund.factor ** queen.fecund;

/** The honey an attempt starts with under `queen`'s Viaticum: `amount × level`. */
export const startingHoney = (queen: Queen): number => TUNING.queen.viaticum.amount * queen.viaticum;
