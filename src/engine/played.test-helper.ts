import { advanceTo, fallen, HEART, type BuildingKind, type GameState } from './engine';
import { buyPowers } from '../pace/between';
import { act, affordable, backToTending } from '../pace/cycle';
import { toNumber } from './num';

/**
 * A scripted player of one shell, for the tests of a shell as played
 * (`lilith-played.pace.test.ts`, `gamaliel-played.pace.test.ts`): sessions of
 * 25 minutes and no breather, played second by second. Each tending buys the
 * cheapest power its jelly covers, as the plain player does, then raises the
 * cheapest building's level the honey covers, again and again (spec 09,
 * Buildings; #475).
 */

const SESSION_MS = 25 * 60_000;
const MAX_SESSIONS = 24;

/** The tending of a player that raises only the buildings `wanted`: the cheapest level the honey covers, until it covers none. */
export function raiseAll(state: GameState, wanted: (building: BuildingKind) => boolean = () => true): GameState {
  state = buyPowers(state, state.clock!).state;
  for (;;) {
    const level = affordable(state).find((l) => wanted(l.what));
    if (level === undefined) return state;
    state = act(state, level.action);
  }
}

/** The same player with no `building`. */
export const without = (building: BuildingKind) => (state: GameState): GameState => raiseAll(state, (b) => b !== building);

/** What a scripted run reports: the played time to the shell's fall (or null), the cells lost, the cells lost by key, the share of the honey made that went to wax, and whether its surges ever struck the Heart. */
export interface Played {
  readonly fellAt: number | null;
  readonly lost: number;
  readonly lostBy: Readonly<Record<string, number>>;
  readonly made: number;
  readonly wax: number;
  readonly heartLost: boolean;
  readonly sessions: number;
}

/** Plays sessions of 25 minutes from `arrived`, which has a habit `h1`, tending before each with `tending`, until the shell falls or `MAX_SESSIONS` are played. */
export function playedFrom(arrived: GameState, tending: (s: GameState) => GameState, sessions = MAX_SESSIONS): Played {
  let state = arrived;
  let at = 0;
  let heartLost = false;
  let played = 0;
  for (; played < sessions && !fallen(state); played++) {
    state = tending(state);
    state = act(state, { type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 25, at });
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
export const say = (name: string, p: Played) =>
  // Written to stderr so a local run shows the figures the ticket asks for.
  process.stderr.write(`${name}: falls ${clock(p.fellAt)} · ${p.sessions} sessions · ${p.lost} cells lost ${JSON.stringify(p.lostBy)} · wax ${(p.wax * 100).toFixed(1)}% of ${Math.round(p.made)} honey made\n`);
