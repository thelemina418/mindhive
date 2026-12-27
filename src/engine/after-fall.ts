/**
 * The time after a heart falls (spec 06, Between shells): the swarm by
 * itself to the shell marked, or, with none, the hive staying on the shell
 * toward its completion. Apart from `play.ts` for its length; `play` hands
 * in how the rest of the time is played. Pure.
 */
import { complete } from './ladder';
import { arrive, marked } from './swarm';
import { reportStart } from './report';
import type { GameState } from './state';

/**
 * Whether the hive waits on a fallen Propylaia for the game's first swarm
 * (#503): it stays though a shell is marked, and the player presses Swarm,
 * so the first one is seen. Every fall after it swarms by itself. It is not
 * staying for the shell's completion, so taking its last cell then pays nothing
 * unless the player has marked no shell.
 */
export const awaitsFirstSwarm = (state: Pick<GameState, 'mark' | 'ladder'>): boolean => state.ladder.defeats.length === 1 && state.ladder.shell === 'propylaia' && marked(state) !== null;

/**
 * `state` the step its shell's heart was taken, its defeat recorded, played
 * on for `ms` more by `playOn`. With a shell marked the hive swarms there
 * at once (`arrive`), and a session or breather under way keeps the half it
 * played on the fallen shell for its return report (`FirstHalf`), its start
 * the arrival. With none, and at the first fall of all, it stays on the shell, and taking its heart with its
 * last cell completes it at once.
 */
export function afterFall(state: GameState, ms: number, playOn: (state: GameState, ms: number) => GameState): GameState {
  if (awaitsFirstSwarm(state)) return playOn(state, ms);
  const to = marked(state);
  if (to === null) {
    if (Object.values(state.map.cells).some((c) => c.side === 'shell')) return playOn(state, ms);
    const { paid, ...kept } = complete(state);
    return playOn({ ...state, ...kept, hive: { ...state.hive, tally: { ...state.hive.tally, completionJelly: state.hive.tally.completionJelly + paid } } }, ms);
  }
  const arrived = arrive(state, to);
  const from = state.session.from;
  if (from === null) return playOn(arrived, ms);
  const half = { shell: state.ladder.shell, defeat: state.ladder.defeats.length - 1, from, to: reportStart(state), changes: state.hive.changes.filter((c) => c.step > from.played) };
  return playOn({ ...arrived, session: { ...arrived.session, half, from: reportStart(arrived) } }, ms);
}
