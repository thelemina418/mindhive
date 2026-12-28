/**
 * The time after a heart falls (spec 06, Between shells): with auto-swarm on
 * the swarm by itself to the shell marked, else the hive staying on the shell
 * toward its completion (#577). Apart from `play.ts` for its length; `play` hands
 * in how the rest of the time is played. Pure.
 */
import { complete, pastTheGate } from './ladder';
import { arrive, marked } from './swarm';
import { heldNow } from './replay';
import { reportStart } from './report';
import type { GameState } from './state';

/**
 * `state` the step its shell's heart was taken, its defeat recorded, played
 * on for `ms` more by `playOn`. With auto-swarm on the hive swarms to the
 * shell marked at once (`arrive`), and a session or breather under way keeps the half it
 * played on the fallen shell for its return report (`FirstHalf`), its start
 * the arrival. With it off the hive stays on the shell, and taking its heart with its
 * last cell completes it at once, but for the gate's.
 */
export function afterFall(state: GameState, ms: number, playOn: (state: GameState, ms: number) => GameState): GameState {
  if (!state.autoSwarm) {
    if (pastTheGate(state) || Object.values(state.map.cells).some((c) => c.side === 'shell')) return playOn(state, ms);
    const { paid, ...kept } = complete(state);
    return playOn({ ...state, ...kept, hive: { ...state.hive, tally: { ...state.hive.tally, completionJelly: state.hive.tally.completionJelly + paid } } }, ms);
  }
  const arrived = arrive(state, marked(state));
  const from = state.session.from;
  if (from === null) return playOn(arrived, ms);
  const half = { shell: state.ladder.shell, defeat: state.ladder.defeats.length - 1, from, to: reportStart(state), changes: state.hive.changes.filter((c) => c.step > from.played), before: state.hive.changes.filter((c) => c.step <= from.played), held: heldNow(state) };
  return playOn({ ...arrived, session: { ...arrived.session, half, from: reportStart(arrived) } }, ms);
}
