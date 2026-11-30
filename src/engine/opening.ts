/**
 * The Opening (spec 10, #85): a quiet plate shown once, before the first
 * screen of a new game, saying what the game is and how its cadence works.
 * Left by `Begin` or Enter; it starts no session. Pure.
 */
import type { GameState } from './state';

/** The state facts the Opening is read from. */
export type OpeningFacts = Pick<GameState, 'openingSeen'>;

/** Whether the Opening shows: a new game whose Opening has not yet been left. */
export const showsOpening = (state: OpeningFacts): boolean => !state.openingSeen;

/** `state` with the Opening left, so it never shows again; the very same state once it has been. */
export const seeOpening = <S extends OpeningFacts>(state: S): S => (showsOpening(state) ? { ...state, openingSeen: true } : state);
