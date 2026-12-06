/**
 * The Opening (spec 03, Disclosure): shown once, before the first screen,
 * while `openingSeen` is false. Left by `Begin` (`seeOpening`); it starts no
 * session. Pure.
 */
import type { GameState } from './state';

/** Whether the Opening shows: its `Begin` not yet pressed. */
export const showsOpening = (state: Pick<GameState, 'openingSeen'>): boolean => !state.openingSeen;

/** `state` with the Opening seen, so it never shows again. */
export const seeOpening = (state: GameState): GameState => ({ ...state, openingSeen: true });
