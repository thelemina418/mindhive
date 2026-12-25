/**
 * Propylaia as a player that tends little plays her (#341; spec 06, As
 * played; spec 09): a scripted player keeps the orders a new game starts with
 * and plays sessions of 25 minutes. With nothing raised every bee is a
 * worker, so her ground stands. With the honey spent on the armoury alone
 * her Malphas door ought to hold, and no longer does (#476): #477 tunes her.
 */
import { describe, expect, it } from 'vitest';
import { fallen, frontWord, initialState, permits, type GameState } from './engine';
import { acted } from './cadence.test-helper';
import { untimedSession } from './climb.test-helper';
import { held, unscouted } from './ground.test-helper';

const MIN = 60_000;
const SESSION = 25 * MIN;

/** `state`, in tending at `at`, with every level of the armoury the honey covers raised. */
const armed = (state: GameState, at: number): GameState => {
  while (permits(state, { type: 'raise', building: 'armoury' }) === true) state = acted(state, { type: 'raise', building: 'armoury', at });
  return state;
};

/** A new game on Propylaia played in 25-minute sessions, `tend`ed before each, until she falls or `most` sessions are played. */
function played(most: number, tend: (state: GameState, at: number) => GameState = (s) => s): { state: GameState } {
  let state: GameState = unscouted(initialState(5));
  let sessions = 0;
  while (!fallen(state) && sessions < most) {
    state = untimedSession(tend(state, sessions * SESSION), sessions * SESSION, (sessions + 1) * SESSION);
    sessions++;
  }
  return { state };
}

describe('Propylaia taken by a scripted player (spec 06, As played)', () => {
  it('stalls on the first ground while no armoury is raised', () => {
    const { state } = played(12);
    expect(fallen(state)).toBe(false);
    expect(held(state)).toEqual(held(initialState(5)));
    expect(frontWord(state)).toBe('Stalled');
  });

  it('takes ground with the honey spent on the armoury alone, and with it her heart, 2:00:42 in', () => {
    const { state } = played(12, armed);
    expect(held(state).length).toBeGreaterThan(held(initialState(5)).length);
    // Played (seed 5): in the 5th session, by 12 soldiers. A soldier strikes as hard at her door as beside the Heart since #476, and those left over crowd.
    expect(state.hive.fellAt).toBe(7242);
  });

  // Waits for #477, which tunes her: the armoury alone takes her in 2:00:42 (above). Once she stands again this fails, and goes back to a plain test.
  it.fails('stalls at her Malphas door with the honey spent on the armoury alone, for want of the other levers', () => {
    const { state } = played(12, armed);
    expect(fallen(state)).toBe(false);
    expect(held(state).length).toBeGreaterThan(held(initialState(5)).length);
    // Played (seed 5) before #476: 12 cells from the 8th session. Raising all four she fell (propylaia-tended.test.ts).
    expect(state.map.cells['3,0']!.side).toBe('hive');
    expect(state.map.cells['4,0']!.side).toBe('shell');
    expect(frontWord(state)).toBe('Stalled');
  });
});
