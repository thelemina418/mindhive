/**
 * The finale (spec 08, #53): the first time a Stone is made, a quiet screen
 * with the line `The Stone is made.`, shown once. Pure.
 */
import type { GameState } from './state';
import { stoneMade } from './progress';

/** The state facts the finale is read from. */
export type FinaleFacts = Pick<GameState, 'stonesMade' | 'finaleSeen' | 'session' | 'honesty'>;

/** Whether the finale shows: a Stone made and the finale not yet seen, in tending with no honesty report owed. */
export const showsFinale = (state: FinaleFacts): boolean =>
  stoneMade(state) && !state.finaleSeen && state.session.mode === 'tending' && !state.honesty;

/** `state` with the finale seen, so it never shows again; the very same state unless it is showing. */
export const seeFinale = <S extends FinaleFacts>(state: S): S => (showsFinale(state) ? { ...state, finaleSeen: true } : state);
