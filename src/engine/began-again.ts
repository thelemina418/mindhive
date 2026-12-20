/**
 * The plate of an attempt begun again (spec 04, The tended hive, Not settled
 * by the prototype; #350): a save whose attempt was in progress when the
 * tended hive arrived begins that attempt again on the same shell, and is
 * shown once, in the manner of the carried plate, what began again and that
 * nothing lasting was lost. `beganAgain` is set when the save arrives and
 * never again; a new game, a save from between attempts and the built game's
 * import never owe it. Pure.
 */
import { showsOpening } from './opening';
import { showsCarried } from './carried';
import { shellOf } from './shells';
import type { GameState } from './state';

/** Whether the plate shows: owed, after the Opening and the carried plate. */
export const showsBeganAgain = (state: GameState): boolean => state.beganAgain === 'owed' && !showsOpening(state) && !showsCarried(state);

/** `state` with the plate seen, so it never shows again. */
export const seeBeganAgain = (state: GameState): GameState => (state.beganAgain === 'owed' ? { ...state, beganAgain: 'seen' } : state);

/** The plate's lines: the shell whose attempt began again, then what was kept. */
export const beganAgainLines = (state: GameState): string[] => [
  `${shellOf(state).name} · the attempt begins again under the hive’s new rules`,
  'Nothing lasting was lost · planet time, habits, royal jelly, Queen powers, achievements, shells defeated, vows',
];
