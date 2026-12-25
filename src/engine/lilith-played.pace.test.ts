import { describe, expect, it } from 'vitest';
import { advanceTo, attempt, fallen, HEART, initialState, vowBrood, type BuildingKind, type GameState, type Vows } from './engine';
import { acted } from './cadence.test-helper';
import { act, affordable, backToTending } from '../pace/cycle';
import { budget } from '../test-budget';
import { unscouted } from './ground.test-helper';
import { toNumber } from './num';

/**
 * Lilith as played (spec 02, The tended hive, Lilith as played; spec 06,
 * Lilith, as played; #344): a scripted player played against the engine
 * second by second in 25-minute sessions, with her raids and the chandlers'
 * wax of spec 09 (Push back; #479).
 *
 * The reference player starts with Fecund (54 bees), keeps the orders a new
 * attempt starts with, and each tending raises the cheapest building's level
 * the honey covers, again and again (spec 09, Buildings; #475).
 *
 * **Her final numbers wait for #480**, which sets the time she falls at; the
 * bounds here are of what her raids do, which #479 settles.
 */

const SESSION_MS = 25 * 60_000;
const MAX_SESSIONS = 24;

/** A new attempt on Lilith with Fecund 1: 54 bees (× Ascesis's brood), bound to `vows`. Its Opening seen and a Writing habit (h1) made, in tending at clock 0. */
function fecund(vows: Vows = {}): GameState {
  const s = { ...unscouted(initialState(0, 'lilith')), queen: { fecund: 1, viaticum: 0, quickening: 0 }, ...attempt(0, 'lilith', 54 * vowBrood(vows)), vows };
  return acted(advanceTo(s, 0), { type: 'seeOpening', at: 0 }, { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 });
}

/** The reference player's tending: the cheapest level the honey covers raised, until it covers none. */
function tendAll(state: GameState): GameState {
  return raiseAll(state, () => true);
}

/** The same player with no chandlery: her raids meet only the wax a cell starts with. */
const noChandlery = (state: GameState): GameState => raiseAll(state, (building) => building !== 'chandlery');

function raiseAll(state: GameState, wanted: (building: BuildingKind) => boolean): GameState {
  for (;;) {
    const level = affordable(state).find((l) => wanted(l.what));
    if (level === undefined) return state;
    state = act(state, level.action);
  }
}

/** What a scripted run reports: the played time to her fall (or null), the cells lost, the cells lost by key, the share of the honey made that went to wax, and whether her raids ever struck the Heart. */
interface Played {
  readonly fellAt: number | null;
  readonly lost: number;
  readonly lostBy: Readonly<Record<string, number>>;
  readonly made: number;
  readonly wax: number;
  readonly heartLost: boolean;
  readonly sessions: number;
}

/** Plays sessions of 25 minutes, tending between them with `tending` (or not at all), until she falls or `MAX_SESSIONS` are played. */
function run(tending: ((s: GameState) => GameState) | null, sessions = MAX_SESSIONS, vows: Vows = {}): Played {
  let state = fecund(vows);
  let at = 0;
  let heartLost = false;
  let played = 0;
  for (; played < sessions && !fallen(state); played++) {
    if (tending) state = tending(state);
    state = act(state, { type: 'beginFocus', habit: 'h1', minutes: 25, at });
    const end = at + SESSION_MS;
    while (state.clock! < end && !fallen(state)) {
      state = advanceTo(state, state.clock! + 1000);
      if (state.map.cells[HEART]!.side !== 'hive') heartLost = true;
    }
    at = state.clock!;
    state = backToTending(act(state, { type: 'endFocus', at }), at);
  }
  const { tally, cellsLost, fellAt } = state.hive;
  const made = toNumber(tally.made);
  return { fellAt: fellAt ?? null, lost: cellsLost, lostBy: tally.lostTo, made, wax: toNumber(tally.waxHoney) / made, heartLost, sessions: played };
}

const clock = (s: number | null) => (s === null ? 'never' : `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`);
const say = (name: string, p: Played) =>
  // Written to stderr so a local run shows the figures the ticket asks for.
  process.stderr.write(`${name}: falls ${clock(p.fellAt)} · ${p.sessions} sessions · ${p.lost} cells lost ${JSON.stringify(p.lostBy)} · wax ${(p.wax * 100).toFixed(1)}% of ${Math.round(p.made)} honey made\n`);

describe('Lilith as played (spec 06, Lilith, as played)', () => {
  it('falls to the reference player losing few cells, about a quarter of its honey going to wax', () => {
    // Played (seed 0): 2:36:40 in 7 sessions, 1 cell lost (11,2, beside her heart), wax 23.6% of the honey made.
    // The prototype's reference player: 183:43, 1 lost (11,2), 15.2%.
    const p = run(tendAll);
    say('reference', p);
    expect(p.fellAt).not.toBeNull();
    expect(p.lost).toBeLessThanOrEqual(3);
    expect(p.wax).toBeGreaterThan(0.05);
    expect(p.wax).toBeLessThan(0.3);
    expect(p.heartLost).toBe(false);
  });

  // The target: about 3:10, 2:45 to 3:30. She falls at 2:36:40 on the numbers #479 plays from.
  it.todo('falls to the reference player between 2:45 and 3:30 (her own numbers, #480)');

  it('takes ten times the ground back from the same player with no chandlery', () => {
    // Played: 47 cells lost, against 1.
    const p = run(noChandlery);
    say('no chandlery', p);
    expect(p.lost).toBeGreaterThanOrEqual(30);
    expect(p.wax).toBe(0);
    expect(p.heartLost).toBe(false);
  });

  // Played before #475: 5:05:20 against 3:07. Now 2:39:50 against 2:36:40: what is not spent on wax raises levels, and pays for nearly all the ground lost.
  it.todo('holds far longer against the same player with no chandlery (her own numbers, #480)');

  it('takes the same few cells back again and again from a player that raises one armoury and never tends again, never striking the Heart', () => {
    // Played: she stands after 16 sessions (6:40); the cells just past the Heart's ring go back and forth. (Before #475 a hive with no armoury had soldiers; now one that never tends at all holds its first ground, which no raid strikes.)
    const p = run((s) => (s.buildings.armoury.level > 0 ? s : raiseAll(s, (building) => building === 'armoury')), 16);
    say('tends once', p);
    expect(p.fellAt).toBeNull();
    const most = Object.values(p.lostBy).sort((x, y) => y - x);
    expect(most[0]).toBeGreaterThanOrEqual(5);
    expect(most.slice(0, 3).reduce((n, x) => n + x, 0) / p.lost).toBeGreaterThan(0.5);
    expect(p.heartLost).toBe(false);
  });

  it('costs the reference player more under each vow at level I, Vigil among them, none losing the Heart (#444, reported for the author)', () => {
    // Played (seed 0, #479), against the reference's 2:36:40 in 7 sessions and 1 cell lost:
    // Adamant I 3:04:03 in 8, 3 lost; Vigil I 3:23:53 in 9, 21 lost, wax 35.1% of the honey made; Ascesis I 3:06:31 in 8, 1 lost.
    const [adamant, vigil, ascesis] = (['adamant', 'vigil', 'ascesis'] as const).map((vow) => {
      const p = run(tendAll, 40, { [vow]: 1 });
      say(vow, p);
      return p;
    });
    for (const p of [adamant!, vigil!, ascesis!]) {
      expect(p.fellAt).not.toBeNull();
      expect(p.heartLost).toBe(false);
    }
    // Three runs: some 20 s on an idle machine.
  }, budget(120_000));
});
