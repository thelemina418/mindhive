/**
 * Propylaia as a player that tends little plays her (#341; spec 06, As
 * played): a scripted player keeps the orders a new game starts with (the
 * caste mix, builders building up, soldiers at 40% kept to what the front can
 * use) and plays sessions of 25 minutes. Since soldiers past the front's room wait (spec 09, #474)
 * her Malphas door holds against soldiers no stingers were bought for: the
 * player stalls there until it buys them.
 */
import { describe, expect, it } from 'vitest';
import { fallen, frontWord, initialState, permits, type GameState } from './engine';
import { acted } from './cadence.test-helper';
import { untimedSession } from './climb.test-helper';
import { unscouted } from './ground.test-helper';

const MIN = 60_000;
const SESSION = 25 * MIN;

/** `state`, in tending at `at`, with every level of stingers the honey covers bought. */
const armed = (state: GameState, at: number): GameState => {
  const buy = { type: 'buyLevel' as const, kind: 'stingers' as const, levels: 'all' as const };
  return permits(state, buy) === true ? acted(state, { ...buy, at }) : state;
};

/** A new game on Propylaia played in 25-minute sessions, `tend`ed before each, until she falls or `most` sessions are played. */
function played(most: number, tend: (state: GameState, at: number) => GameState = (s) => s): { state: GameState; sessions: number } {
  let state: GameState = unscouted(initialState(5));
  let sessions = 0;
  while (!fallen(state) && sessions < most) {
    state = untimedSession(tend(state, sessions * SESSION), sessions * SESSION, (sessions + 1) * SESSION);
    sessions++;
  }
  return { state, sessions };
}

describe('Propylaia taken by a scripted player (spec 06, As played)', () => {
  it('stalls at her Malphas door while no stingers are bought', () => {
    const { state } = played(12);
    expect(fallen(state)).toBe(false);
    expect(state.map.cells['3,0']!.side).toBe('hive');
    expect(state.map.cells['4,0']!.side).toBe('shell');
    expect(frontWord(state)).toBe('Stalled');
  });

  it('falls to the orders a new game starts with and the honey spent on stingers, in 25-minute sessions, within 4½ hours played', () => {
    const { state, sessions } = played(12, armed);
    expect(fallen(state)).toBe(true);
    expect(state.ladder.defeats.map((d) => d.shell)).toEqual(['propylaia']);
    // Played (seed 5): 7,260 s, 2:01:00, in its 5th session.
    expect(state.hive.fellAt).toBeLessThan(4.5 * 3600);
    expect(sessions).toBe(5);
  });
});
