/**
 * The time after a heart falls (spec 06, Between shells; spec 09, The second
 * hive): the hive stays on the shell and plays on toward its completion,
 * unless a second hive takes over (`changedOver`). Apart from `play.ts` for its
 * length; `play` hands in how the rest of the time is played. Pure.
 */
import { complete, pastTheGate } from './ladder';
import { changedOver } from './second-hive';
import type { GameState } from './state';

/** `state` completed by the last of its shell's cells: the completion recorded and paid, and counted. */
function whole(state: GameState): GameState {
  const { paid, ...kept } = complete(state);
  return { ...state, ...kept, hive: { ...state.hive, tally: { ...state.hive.tally, completionJelly: state.hive.tally.completionJelly + paid } } };
}

/**
 * `state` the step its shell's heart was taken, its defeat recorded, played
 * on for `ms` more by `playOn`, by the other hive if it takes over. Taking
 * the heart with the shell's last cell completes it at once, but for the
 * gate's.
 */
export function afterFall(state: GameState, ms: number, playOn: (state: GameState, ms: number) => GameState): GameState {
  if (pastTheGate(state) || Object.values(state.map.cells).some((c) => c.side === 'shell')) return playOn(changedOver(state, 'fall'), ms);
  const done = whole(state);
  const other = changedOver(done, 'fall');
  return playOn(other === done ? changedOver(done, 'last') : other, ms);
}
