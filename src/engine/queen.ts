/**
 * The Queen powers (spec 06, Queen powers): permanent hive-wide upgrades bought with
 * royal jelly in the bivouac and nowhere else, and applied to every attempt
 * that begins after. What a power costs, whether it may be bought, and what
 * it does are read here, so buying, leaving the bivouac, `play` and the
 * readouts share one rule. Pure.
 */
import { gte, sub } from './num';
import { TUNING } from './tuning';
import { inBivouac, type GameState, type Queen, type QueenPower } from './state';

/** Each power's name, as the panel and the Inspector show it. */
export const POWER_NAMES: Readonly<Record<QueenPower, string>> = { fecund: 'Fecund', viaticum: 'Viaticum', quickening: 'Quickening', temenos: 'Temenos' };

/** The levels a power may reach: Temenos one, the rest without end. */
export const MOST_LEVELS: Readonly<Partial<Record<QueenPower, number>>> = { temenos: 1 };

/** The threshold's powers (spec 06, Redeemed spheres): those on offer in every bivouac, in the panel's order. Temenos, which has nothing to pay now a building costs no honey, is not: a save that holds it keeps it, and it does nothing. */
export type OfferedPower = Exclude<QueenPower, 'temenos'>;
export const OFFERED: readonly OfferedPower[] = ['fecund', 'viaticum', 'quickening'];

/** Whether `power` is on offer (`OFFERED`). */
const offered = (power: QueenPower): power is OfferedPower => (OFFERED as readonly QueenPower[]).includes(power);

/** Whether `queen` holds every level `power` has: none is left to buy. */
export const fullyHeld = (queen: Queen, power: QueenPower): boolean => queen[power] >= (MOST_LEVELS[power] ?? Infinity);

/** The royal jelly `power`'s next level costs: the first `queen.first`, the same for every power; each later `price × growth^level`. */
export const powerPrice = (queen: Queen, power: QueenPower): number => {
  const level = queen[power];
  if (level === 0) return TUNING.queen.first;
  const { price, growth } = TUNING.queen[power];
  return price * growth ** level;
};

/** Whether `power`'s next level may be bought now: in the bivouac, on offer, a level left to hold, and the jelly covers its price. */
export const mayBuyPower = (state: GameState, power: QueenPower): boolean =>
  inBivouac(state) && offered(power) && !fullyHeld(state.queen, power) && gte(state.jelly, powerPrice(state.queen, power));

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
