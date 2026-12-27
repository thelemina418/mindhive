/** Test helper: a climb up the ladder, set by hand below a shell's last cell, and the fall and swarm play takes from it. */
import { advanceTo, shellAt, shellById, type Defeat, type GameState, type ShellId } from './engine';
import { awaitsFirstSwarm } from './after-fall';
import { acted } from './cadence.test-helper';
import { lastCell } from './ground.test-helper';

const MIN = 60_000;

/** Each shell below `place` fallen once. */
export const defeatsBelow = (place: number): Defeat[] => Array.from({ length: place }, (_, p) => ({ shell: shellAt(p).id, vows: {}, credited: 0 }));

/** The last cell of `shell` (by id, or by its place on the ladder), every shell below it fallen once. */
export const climbedTo = (shell: ShellId | number): GameState => {
  const { id, place } = typeof shell === 'number' ? shellAt(shell) : shellById(shell);
  const s = lastCell(id);
  return { ...s, ladder: { ...s.ladder, defeats: defeatsBelow(place) } };
};

/** `state` played through an untimed session from `at` to `to`, its report dismissed. */
export const untimedSession = (state: GameState, at: number, to: number): GameState =>
  acted(advanceTo(acted(advanceTo(state, at), { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at }), to), { type: 'endFocus', at: to }, { type: 'dismiss', at: to });

/** `state`'s shell taken in an untimed session from `at` to `to` (a quarter hour from the start unless given), the hive swarming to the shell marked, by itself but for the game's first swarm (#503), and the report dismissed. */
export function fallAndSwarm(state: GameState, at = 0, to = at + 15 * MIN): GameState {
  const after = untimedSession(state, at, to);
  return awaitsFirstSwarm(after) ? acted(after, { type: 'swarm', at: to }) : after;
}
