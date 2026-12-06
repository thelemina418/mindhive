/**
 * The orders (spec 04, Orders): the caste mix and the push, set in tending
 * and acting from the next played second, and the readouts of all three
 * (the rally marker's own rules are in rally.ts). Pure.
 */
import { depthOf } from './map';
import { strikes } from './hive';
import { perSecond } from './num';
import { rallyReadout } from './rally';
import { PUSHES, type GameState, type Push } from './state';

/** The caste mix's step, in whole percent. */
export const SHARE_STEP = 5;

/** Whether `soldiers` is a caste mix the player may set: a whole percent from 0 to 100, in steps of 5. */
export const isShare = (soldiers: number): boolean => Number.isInteger(soldiers) && soldiers >= 0 && soldiers <= 100 && soldiers % SHARE_STEP === 0;

/** Whether `setCastes` would change something: a share, and not the one set. */
export const mayCastes = (state: GameState, soldiers: number): boolean => isShare(soldiers) && soldiers !== state.orders.soldiers;

/** Whether `setPush` would change something: a push, and not the one set. */
export const mayPush = (state: GameState, push: Push): boolean => PUSHES.includes(push) && push !== state.orders.push;

/** `state` with the caste mix set: the bees already hatched keep their caste. */
export const setCastes = (state: GameState, soldiers: number): GameState => ({ ...state, orders: { ...state.orders, soldiers } });

/** `state` with the push set. */
export const setPush = (state: GameState, push: Push): GameState => ({ ...state, orders: { ...state.orders, push } });

/** One order as a readout: its name, its setting and its effect (null when it has none: `Rally · none`). */
export interface OrderReadout {
  readonly name: string;
  readonly value: string;
  readonly effect: string | null;
}

/**
 * The orders' readouts (spec 04, Orders): the caste mix with the strike per
 * second now (`Soldiers · 35% · strike 21/s`), and the push with the depth of
 * the cell it leads the strike to (`Push · heart · striking depth 4`), or
 * `nothing to strike` while every soldier guards, and the rally marker
 * (`rallyReadout`).
 */
export function ordersReadout(state: GameState): { castes: OrderReadout; push: OrderReadout; rally: OrderReadout } {
  const struck = Object.entries(strikes(state));
  const strike = struck.reduce((n, [, x]) => n + x, 0);
  // The strike's first cell takes its largest share; the first listed wins a tie, as ranked.
  const lead = struck.reduce<[string, number] | null>((best, x) => (best === null || x[1] > best[1] ? x : best), null);
  return {
    castes: { name: 'Soldiers', value: `${state.orders.soldiers}%`, effect: `strike ${perSecond(strike)}` },
    push: { name: 'Push', value: state.orders.push, effect: lead ? `striking depth ${depthOf(lead[0])}` : 'nothing to strike' },
    rally: rallyReadout(state),
  };
}
