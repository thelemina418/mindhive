import { advance, honeyRate, initialState, waxOn, workingNow, type GameState } from './engine';
import { alsoHeld, trained } from './ground.test-helper';
import { D } from './num';

/** Cells of Lilith's past those beside the Heart: held, the front runs through them and her husks strike it. */
export const FRONT = ['2,-2', '2,-1', '2,0', '1,1', '0,2', '3,-2', '3,-1', '2,1'];

/** A new Lilith attempt (seed 5) holding `FRONT` too, none of it walled, with `chandlers` trained, set by hand, and `honey` in hand. */
export function onFront(chandlers = 0, honey = 1e6): GameState {
  const s = alsoHeld(initialState(5, 'lilith'), ...FRONT);
  return { ...(chandlers === 0 ? s : trained(s, { chandlers })), honey: D(honey) };
}

/** A new Lilith attempt with more wall to lay than its three chandlers lay in minutes. */
export const shortOfWax = (): GameState => onFront(3);

/** The wax on every cell of `state`, added up. */
export const waxIn = (state: GameState): number => Object.keys(state.wax).reduce((n, k) => n + waxOn(state.wax, k), 0);

/** What `state` lays and makes: the wax a played second lays, the honey rate and each soldier's strike. */
export function laying(state: GameState): { played: number; honey: number; strike: number } {
  return {
    played: waxIn(advance(state, 1, 'focus')) - waxIn(state),
    honey: honeyRate(state).toNumber(),
    strike: workingNow(state).armoury.each,
  };
}
