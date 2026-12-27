/** Test helper: games built through real actions, throwing when the engine refuses one. */
import { advanceTo, apply, initialState, permits, type Action, type GameState, type Planet } from './engine';

/** `state` after each action in turn, throwing when `permits` refuses one. */
export function acted(state: GameState, ...actions: Action[]): GameState {
  return actions.reduce((s, action) => {
    const permit = permits(s, action);
    if (permit !== true) throw new Error(`${action.type} refused (${JSON.stringify(permit)})`);
    return apply(s, action);
  }, state);
}

/** A new game, its clock started at 0, with a Writing habit (h1) on ☽ and a Running habit (h2) on ♂. */
export const habited = (): GameState =>
  acted(advanceTo(initialState(0, 'lilith'), 0), { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 }, { type: 'createHabit', name: 'Running', planet: 'Mars', at: 0 });

/** `habited()` in a focus session on `habit` for `minutes` (null: untimed), begun at 0. */
export const focusing = (minutes: number | null, habit: string | null = 'h1', planet: Planet = habit === null ? 'Sun' : habit === 'h2' ? 'Mars' : 'Moon'): GameState => acted(habited(), { type: 'beginFocus', planet, habit, minutes, at: 0 });

/** `state` hidden at wall-clock `at` (ms). */
export const hiddenAt = (state: GameState, at: number): GameState => acted(advanceTo(state, at), { type: 'hide', at });
