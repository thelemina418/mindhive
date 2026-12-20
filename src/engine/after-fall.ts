/**
 * The time after a heart falls (spec 06, Between shells): the swarm by
 * itself to the shell scouted, or, with none, the hive staying on hers
 * toward her completion. Apart from `play.ts` for its length; `play` hands
 * in how the rest of the time is played. Pure.
 */
import { complete } from './ladder';
import { arrive, scouted } from './swarm';
import { reportStart } from './report';
import type { GameState } from './state';

/**
 * `state` the step its shell's heart was taken, its defeat recorded, played
 * on for `ms` more by `playOn`. With a shell scouted the hive swarms there
 * at once (`arrive`), and a session or breather under way keeps the half it
 * played on the fallen shell for its return report (`FirstHalf`), its start
 * the arrival. With none it stays on hers, and taking her heart with her
 * last cell completes her at once.
 */
export function afterFall(state: GameState, ms: number, playOn: (state: GameState, ms: number) => GameState): GameState {
  const to = scouted(state);
  if (to === null) {
    if (Object.values(state.map.cells).some((c) => c.side === 'shell')) return playOn(state, ms);
    const { paid, ...kept } = complete(state);
    return playOn({ ...state, ...kept, hive: { ...state.hive, tally: { ...state.hive.tally, completionJelly: state.hive.tally.completionJelly + paid } } }, ms);
  }
  const arrived = arrive(state, to);
  const from = state.session.from;
  if (from === null) return playOn(arrived, ms);
  const half = { shell: state.ladder.shell, defeat: state.ladder.defeats.length - 1, from, to: reportStart(state) };
  return playOn({ ...arrived, session: { ...arrived.session, half, from: reportStart(arrived) } }, ms);
}
