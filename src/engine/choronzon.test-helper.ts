/** Test helper: an attempt on Choronzon, reached through play with a rally marker carried into it (spec 08). */
import { advanceTo, depthOf, mapCells, shellById, type GameState } from './engine';
import { acted } from './cadence.test-helper';
import { lastCell } from './ground.test-helper';

const MIN = 60_000;

/** A deep cell on Gha'agsheblah's ground and Choronzon's both, far from the shallow front, so a marker there would turn the strike. */
export const MARK = mapCells(shellById('ghagsheblah')).find(({ key }) => depthOf(key) === 12 && mapCells(shellById('choronzon')).some((p) => p.key === key))!.key;

/** `state` played through an untimed session from `at` to `to`, its report dismissed. */
export const session = (state: GameState, at: number, to: number): GameState =>
  acted(advanceTo(acted(advanceTo(state, at), { type: 'beginFocus', habit: null, minutes: null, at }), to), { type: 'endFocus', at: to }, { type: 'dismiss', at: to });

/** `state`'s last cell taken in a minute's session from `at`, and the hive swarmed: the bivouac, at `at` + 1 minute. */
export const swarmedFrom = (state: GameState, at: number): GameState => acted(session(state, at, at + MIN), { type: 'swarm', at: at + MIN });

/** `state`'s last cell taken as `swarmedFrom` takes it, and the next shell left for: its attempt, fresh, at `at` + 1 minute. */
export const fallInto = (state: GameState, at: number): GameState => acted(swarmedFrom(state, at), { type: 'leaveBivouac', at: at + MIN });

/** Gha'agsheblah's last cell, every shell below her fallen once, with the rally marker set at `MARK`. */
export function lastOfGhagsheblah(): GameState {
  const s = lastCell('ghagsheblah');
  const below = ['lilith', 'gamaliel', 'samael', 'aarab-zaraq', 'thagirion', 'golachab'] as const;
  const climbed = { ...s, ladder: { ...s.ladder, defeats: below.map((shell) => ({ shell, vows: [], credited: 0 })) } };
  return acted(climbed, { type: 'setRally', rally: MARK, at: 0 });
}

/** Choronzon's attempt, fresh at 1 minute, with the rally marker set on Gha'agsheblah at `MARK` and carried into it. */
export const onChoronzon = (): GameState => fallInto(lastOfGhagsheblah(), 0);
