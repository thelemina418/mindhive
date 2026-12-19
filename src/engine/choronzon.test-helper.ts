/** Test helper: an attempt on Choronzon, reached through play with a rally marker carried into it (spec 08). */
import { depthOf, initialState, mapCells, shellById, type GameState } from './engine';
import { acted } from './cadence.test-helper';
import { climbedTo, fallAndSwarm } from './climb.test-helper';

const MIN = 60_000;

/** A deep cell on Gha'agsheblah's ground, Choronzon's and Satariel's, far from the shallow front, so a marker there would turn the strike. */
export const MARK = mapCells(shellById('ghagsheblah')).find(({ key }) => depthOf(shellById('ghagsheblah'), key) === 13 && (['choronzon', 'satariel'] as const).every((id) => mapCells(shellById(id)).some((p) => p.key === key)))!.key;

/** `state`'s last cell taken in a minute's untimed session from `at`, the hive swarmed, and the next shell left for: its attempt, fresh, at `at` + 1 minute. */
export const fallInto = (state: GameState, at: number): GameState => acted(fallAndSwarm(state, at, at + MIN), { type: 'leaveBivouac', at: at + MIN });

/** Gha'agsheblah's last cell, every shell below her fallen once, with the rally marker set at `MARK` while it was hers (a marker goes only on her ground), and the ground then held by hand. */
export function lastOfGhagsheblah(): GameState {
  const climbed = climbedTo('ghagsheblah');
  const marked = acted({ ...climbed, map: initialState(5, 'ghagsheblah').map }, { type: 'setRally', rally: MARK, at: 0 });
  return { ...marked, map: climbed.map };
}

/** Choronzon's attempt, fresh at 1 minute, with the rally marker set on Gha'agsheblah at `MARK` and carried into it. */
export const onChoronzon = (): GameState => fallInto(lastOfGhagsheblah(), 0);
