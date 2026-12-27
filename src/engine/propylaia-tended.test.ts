/**
 * Propylaia against a player that tends (review of #338; spec 06, As played;
 * spec 09, Buildings): a scripted player keeps the orders a new game starts
 * with, all the bees of each caste its buildings have room for and nothing in
 * the training queue; each tending it raises the cheapest building's level
 * the honey covers, again and again. It plays sessions of 25 minutes until
 * the shell's heart falls. The author's target is about 1:20 played, within 1:10 to
 * 1:45; this test reports the time and does not tune to it (#477 does).
 */
import { describe, expect, it } from 'vitest';
import { advanceTo, fallen, initialState, type GameState } from './engine';
import { acted } from './cadence.test-helper';
import { act, affordable, backToTending } from '../pace/cycle';
import { unmarked } from './ground.test-helper';

const SESSION_MS = 25 * 60_000;
const MAX_SESSIONS = 12;

/** One tending: the cheapest level the honey covers raised, until it covers none. */
function tendAll(state: GameState): GameState {
  for (;;) {
    const [level] = affordable(state);
    if (level === undefined) return state;
    state = act(state, level.action);
  }
}

/** A new game on Propylaia (seed 5), its Opening seen and a habit made, tended and played in 25-minute sessions until it falls or `MAX_SESSIONS` are played. */
function run(): { fellAt: number | null; sessions: number; state: GameState } {
  let state = acted(advanceTo(unmarked(initialState(5)), 0), { type: 'seeOpening', at: 0 }, { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 });
  let at = 0;
  let sessions = 0;
  for (; sessions < MAX_SESSIONS && !fallen(state); sessions++) {
    state = tendAll(state);
    state = act(state, { type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 25, at });
    state = advanceTo(state, at + SESSION_MS);
    at = state.clock!;
    state = backToTending(act(state, { type: 'endFocus', at }), at);
  }
  return { fellAt: state.hive.fellAt ?? null, sessions, state };
}

const clock = (s: number) => `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

describe('Propylaia taken by a player that tends (spec 06, As played; review of #338)', () => {
  it('falls within the target of about 1:20 (1:10 to 1:45), and reports its time', () => {
    const { fellAt, sessions, state } = run();
    // Written to stderr so a local run shows the figure the review asks for.
    process.stderr.write(`tended Propylaia: falls ${fellAt === null ? 'never' : clock(fellAt)} · ${sessions} sessions · ${JSON.stringify(state.buildings)}\n`);
    // Played (seed 5): 1:15:42 in its 4th session (#477, the shell's numbers and an attempt's start). It was 1:39:03 on #476's, and 2:28:34 before cells rose without end (#476), 2:07:09 before the levers (#475), and 1:35:21 before #474.
    expect(fallen(state)).toBe(true);
    expect(fellAt).toBeGreaterThanOrEqual((70 / 60) * 3600);
    expect(fellAt).toBeLessThanOrEqual(1.75 * 3600);
  });
});
