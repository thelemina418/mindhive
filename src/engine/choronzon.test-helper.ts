/** Test helper: an attempt on Choronzon, reached through play with a beeline drawn on the shell before her (spec 08). */
import { depthOf, initialState, mapCells, shellById, shortestBeeline, type GameState } from './engine';
import { acted } from './cadence.test-helper';
import { climbedTo, fallAndSwarm } from './climb.test-helper';

const MIN = 60_000;

/** A deep cell on Gha'agsheblah's ground, Choronzon's and Satariel's, far from the shallow front, so a beeline to it would turn the strike. */
export const MARK = mapCells(shellById('ghagsheblah')).find(({ key }) => depthOf(shellById('ghagsheblah'), key) === 13 && (['choronzon', 'satariel'] as const).every((id) => mapCells(shellById(id)).some((p) => p.key === key)))!.key;

/** `state`'s last cell taken in a minute's untimed session from `at`, the hive swarming by itself to the next shell: its attempt, at `at` + 1 minute. */
export const fallInto = (state: GameState, at: number): GameState => fallAndSwarm(state, at, at + MIN);

/** Gha'agsheblah's last cell, every shell below her fallen once, with a beeline drawn to `MARK` over the aim heart while it was her ground, and the ground then held by hand. */
export function lastOfGhagsheblah(): GameState {
  const climbed = climbedTo('ghagsheblah');
  const fresh = { ...climbed, map: initialState(5, 'ghagsheblah').map };
  const drawn = acted(fresh, { type: 'setAim', aim: 'heart', at: 0 }, { type: 'setBeeline', beeline: shortestBeeline(fresh, MARK), at: 0 });
  return { ...drawn, map: climbed.map };
}

/** Choronzon's attempt, fresh at 1 minute, swarmed into from Gha'agsheblah with a beeline drawn. */
export const onChoronzon = (): GameState => fallInto(lastOfGhagsheblah(), 0);
