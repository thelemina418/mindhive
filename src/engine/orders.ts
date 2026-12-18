/**
 * The orders (spec 04, Orders): the soldiers' share's step and the push,
 * set in tending and acting from the next played second, and the readouts of
 * the share, the push and the rally marker (the caste mix's own rules are in
 * caste-mix.ts, the rally marker's in rally.ts). Pure.
 */
import { depthOf } from './map';
import { shellOf } from './shells';
import { bees, strikes } from './hive';
import { perSecond } from './num';
import { rallyReadout } from './rally';
import { PUSHES, type GameState, type OrderReadout, type Push } from './state';

/** The soldiers' share's step, in whole percent. */
export const SHARE_STEP = 5;

/** Whether `soldiers` is a soldiers' share the player may set: a whole percent from 0 to 100, in steps of 5. */
export const isShare = (soldiers: number): boolean => Number.isInteger(soldiers) && soldiers >= 0 && soldiers <= 100 && soldiers % SHARE_STEP === 0;

/** Whether `setPush` would change something: a push, and not the one set. */
export const mayPush = (state: GameState, push: Push): boolean => PUSHES.includes(push) && push !== state.orders.push;

/** `state` with the push set. */
export const setPush = (state: GameState, push: Push): GameState => ({ ...state, orders: { ...state.orders, push } });

/**
 * The orders' readouts (spec 04, Orders): the soldiers' share with the
 * soldiers it keeps and their strike per second now (`Soldiers · 40% · 4 ·
 * strike 4/s`), the push with the depth of the cell it leads the strike to
 * (`Push · heart · striking depth 4`), or `nothing to strike`, and the rally
 * marker (`rallyReadout`).
 */
export function ordersReadout(state: GameState): { castes: OrderReadout; push: OrderReadout; rally: OrderReadout } {
  const struck = Object.entries(strikes(state));
  const strike = struck.reduce((n, [, x]) => n + x, 0);
  // The strike's first cell takes its largest share; the first listed wins a tie, as ranked.
  const lead = struck.reduce<[string, number] | null>((best, x) => (best === null || x[1] > best[1] ? x : best), null);
  return {
    castes: { name: 'Soldiers', value: `${state.orders.soldiers}%`, effect: `${bees(state).soldiers} · strike ${perSecond(strike)}` },
    push: { name: 'Push', value: state.orders.push, effect: lead ? `striking depth ${depthOf(shellOf(state), lead[0])}` : 'nothing to strike' },
    rally: rallyReadout(state),
  };
}
