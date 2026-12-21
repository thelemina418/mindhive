/**
 * The orders (spec 04, Orders; ADR 0025): the soldiers' share's step and the
 * aim, set in tending and acting from the next played second, and the
 * readouts of the share and the aim (the caste mix's own rules are in
 * caste-mix.ts, the beeline's in beeline.ts). Pure.
 */
import { depthOf } from './map';
import { shellOf } from './shells';
import { bees, strikes } from './hive';
import { perSecond } from './num';
import { aimInEffect, beelineInEffect } from './beeline';
import { AIMS, type Aim, type GameState, type OrderReadout } from './state';

/** The soldiers' share's step, in whole percent. */
export const SHARE_STEP = 5;

/** Whether `soldiers` is a soldiers' share the player may set: a whole percent from 0 to 100, in steps of 5. */
export const isShare = (soldiers: number): boolean => Number.isInteger(soldiers) && soldiers >= 0 && soldiers <= 100 && soldiers % SHARE_STEP === 0;

/**
 * Whether `setAim` would change something: an aim, and not the one set;
 * `beeline` only with a beeline in effect, so never with none drawn and never
 * on Choronzon (ADR 0025; spec 04, The beeline).
 */
export const mayAim = (state: GameState, aim: Aim): boolean => AIMS.includes(aim) && aim !== state.orders.aim && (aim !== 'beeline' || beelineInEffect(state) !== null);

/** `state` with the aim set. The beeline stays as drawn: under any aim but `beeline` it has no effect. */
export const setAim = (state: GameState, aim: Aim): GameState => ({ ...state, orders: { ...state.orders, aim } });

/**
 * The orders' readouts (spec 04, Orders): the soldiers' share with the
 * soldiers it keeps and their strike per second now (`Soldiers · 40% · 4 ·
 * strike 2.8/s`), and the aim in effect with the depth of the first cell
 * struck in its order (`Aim · heart · striking depth 4`), or `nothing to
 * strike`.
 */
export function ordersReadout(state: GameState): { castes: OrderReadout; aim: OrderReadout } {
  const struck = Object.entries(strikes(state));
  const strike = struck.reduce((n, [, x]) => n + x, 0);
  // The first struck in the aim's order.
  const lead = struck[0] ?? null;
  return {
    castes: { name: 'Soldiers', value: `${state.orders.soldiers}%`, effect: `${bees(state).soldiers} · strike ${perSecond(strike)}` },
    aim: { name: 'Aim', value: aimInEffect(state), effect: lead ? `striking depth ${depthOf(shellOf(state), lead[0])}` : 'nothing to strike' },
  };
}
