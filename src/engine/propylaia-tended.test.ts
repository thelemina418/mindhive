/**
 * Propylaia against a player that tends (review of #338; spec 06, As played):
 * a scripted player keeps the caste mix a new game starts with, its builders
 * building up and its soldiers at 40% kept to what the front can use; each
 * tending it buys every measure of propolis the honey covers and places the next
 * kind of its list (a nursery and a lodge, in turn) where
 * the plain player would (`siteFor`), then spends the rest of the honey on
 * the cheapest strength level, again and again. It plays sessions of 25
 * minutes until her heart falls. The author's target is about 1:20 played,
 * within 1:10 to 1:45; this test reports the time and does not tune to it.
 * Since soldiers past the front's room wait (spec 09, #474) she falls past the band.
 */
import { describe, expect, it } from 'vitest';
import { advanceTo, propolis, fallen, initialState, permits, copyPrice, type BuildingKind, type GameState } from './engine';
import { acted } from './cadence.test-helper';
import { act, affordable, backToTending } from '../pace/cycle';
import { siteFor } from '../pace/sites';
import { unscouted } from './ground.test-helper';

const SESSION_MS = 25 * 60_000;
const MAX_SESSIONS = 12;
const LIST: readonly BuildingKind[] = ['nursery', 'lodge'];

/** The tending at `at`: every point the honey covers bought, the list's next kinds placed on the points free, the rest on strength. */
function tendAll(state: GameState, at: number): GameState {
  for (;;) {
    while (permits(state, { type: 'buyPropolis' }) === true) state = act(state, { type: 'buyPropolis', at });
    const placed = Object.keys(state.buildings).length + Object.keys(state.sites).length;
    const kind = LIST[placed % LIST.length]!;
    const free = propolis(state).total - propolis(state).used;
    if (copyPrice(state, kind) > free) break;
    const cell = siteFor(state);
    if (cell === null) break;
    state = act(state, { type: 'place', kind, cell, at });
  }
  for (;;) {
    const level = affordable(state).find((p) => p.what !== 'propolis');
    if (level === undefined) return state;
    state = act(state, level.action);
  }
}

/** A new game on Propylaia (seed 5), its Opening seen and a habit made, tended and played in 25-minute sessions until she falls or `MAX_SESSIONS` are played. */
function run(): { fellAt: number | null; sessions: number; state: GameState } {
  let state = acted(advanceTo(unscouted(initialState(5)), 0), { type: 'seeOpening', at: 0 }, { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 });
  let at = 0;
  let sessions = 0;
  for (; sessions < MAX_SESSIONS && !fallen(state); sessions++) {
    state = tendAll(state, at);
    state = act(state, { type: 'beginFocus', habit: 'h1', minutes: 25, at });
    state = advanceTo(state, at + SESSION_MS);
    at = state.clock!;
    state = backToTending(act(state, { type: 'endFocus', at }), at);
  }
  return { fellAt: state.hive.fellAt ?? null, sessions, state };
}

const clock = (s: number) => `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

describe('Propylaia taken by a player that tends (spec 06, As played; review of #338)', () => {
  it('falls, and reports its time past the target of about 1:20 (1:10 to 1:45)', () => {
    const { fellAt, sessions, state } = run();
    // Written to stderr so a local run shows the figure the review asks for.
    process.stderr.write(`tended Propylaia: falls ${fellAt === null ? 'never' : clock(fellAt)} · ${sessions} sessions · ${JSON.stringify(state.strength)} · ${JSON.stringify(state.buildings)}\n`);
    // Played (seed 5): 2:07:09 in its 6th session. It was 1:35:21, within the band, while soldiers past the front's room slowed a cell's recovery (#474).
    expect(fallen(state)).toBe(true);
    expect(fellAt).toBeGreaterThanOrEqual((70 / 60) * 3600);
    expect(fellAt).toBeLessThanOrEqual(2.25 * 3600);
  });
});
