/**
 * The aim (spec 04, Orders; ADR 0025), set in tending and acting from the
 * next played second, and its readout; and the halt, which stops the two arms
 * short of the thorns (#563). What is wanted of each caste and the
 * training queue are training.ts's, the beeline beeline.ts's. Pure.
 */
import { depthOf } from './map';
import { shellOf } from './shells';
import { strikes } from './hive';
import { surgesOf } from './husks';
import { aimInEffect, beelineInEffect } from './beeline';
import { AIMS, type Aim, type GameState, type OrderReadout } from './state';

/**
 * Whether `setAim` would change something: an aim, and not the one set;
 * `beeline` only with a beeline in effect, so never with none drawn and never
 * on Choronzon (ADR 0025; spec 04, The beeline).
 */
export const mayAim = (state: GameState, aim: Aim): boolean => AIMS.includes(aim) && aim !== state.orders.aim && (aim !== 'beeline' || beelineInEffect(state) !== null);

/** `state` with the aim set. The beeline stays as drawn: under any aim but `beeline` it has no effect. */
export const setAim = (state: GameState, aim: Aim): GameState => ({ ...state, orders: { ...state.orders, aim } });

/** Whether `setHalt` would change something: on a shell that sends surges, whose heart stands. */
export const mayHalt = (state: GameState, on: boolean): boolean => surgesOf(state) !== null && on !== state.orders.halt;

/** `state` with the two arms told to stop at the thorns, or to go past them (#563). */
export const setHalt = (state: GameState, on: boolean): GameState => ({ ...state, orders: { ...state.orders, halt: on } });

/** The aim's readout (spec 04, Orders): the aim in effect with the depth of the first cell struck in its order (`Aim · heart · striking depth 4`), or `nothing to strike`. */
export function aimReadout(state: GameState): OrderReadout {
  // The first struck in the aim's order.
  const lead = Object.keys(strikes(state))[0];
  return { name: 'Aim', value: aimInEffect(state), effect: lead === undefined ? 'nothing to strike' : `striking depth ${depthOf(shellOf(state), lead)}` };
}
