/**
 * Propylaia falls as she was played (#341; spec 06, As played): a scripted
 * player keeps the orders a new game starts with (the caste mix, builders
 * building up, soldiers at 40% kept to what the front can use) and plays sessions of 25
 * minutes until her heart falls. The author's target is about 1:20 played,
 * within 1:10 to 1:45, reached for certain only once buildings (#342) and
 * strength (#343) are built too; until then the time is reported in
 * `docs/build-log.md` (#341) and held under a ceiling here.
 */
import { describe, expect, it } from 'vitest';
import { fallen, initialState, type GameState } from './engine';
import { untimedSession } from './climb.test-helper';
import { unscouted } from './ground.test-helper';

const MIN = 60_000;
const SESSION = 25 * MIN;

/** A new game on Propylaia played in 25-minute sessions, tending between them changing nothing, until she falls or `most` sessions are played. */
function played(most: number): { state: GameState; sessions: number } {
  let state: GameState = unscouted(initialState(5));
  let sessions = 0;
  while (!fallen(state) && sessions < most) {
    state = untimedSession(state, sessions * SESSION, (sessions + 1) * SESSION);
    sessions++;
  }
  return { state, sessions };
}

describe('Propylaia taken by a scripted player (spec 06, As played)', () => {
  it('falls to the orders a new game starts with, in 25-minute sessions, within 4½ hours played', () => {
    const { state, sessions } = played(12);
    expect(fallen(state)).toBe(true);
    expect(state.ladder.defeats.map((d) => d.shell)).toEqual(['propylaia']);
    // 15,642 s, 4:20:42, in its 11th session (#341, before #342; #343's strength is merged, but this player buys none).
    expect(state.hive.fellAt).toBeLessThan(4.5 * 3600);
    expect(sessions).toBe(11);
  });
});
