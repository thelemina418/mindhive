/**
 * The pace runner's attempts (spec 06, Pace runner): one kept while it
 * lasts, and ended at the fall that swarms the hive on, or at the run's end.
 * Apart from `run.ts` for its length.
 */
import { paid, type ByKind, type GameState, type QueenPower, type ShellId } from '../engine/engine';
import type { Early } from './early';
import type { Flicker } from './flicker';
import type { Attempt } from './run';

/** An attempt as the run keeps it while it lasts. */
export interface Ongoing {
  readonly shell: ShellId;
  readonly from: number;
  readonly powers: QueenPower[];
  readonly afford: number[];
  early: Early | undefined;
  readonly flicker: Flicker[];
  /** Its defeats as it began, and the seed of its layout: a new seed is a swarm. */
  readonly defeats: number;
  readonly seed: number;
}

/** An attempt begun at `state`, `from` credited hours on (its own start, or the fall that ended the last). */
export const begin = (state: GameState, from: number = state.credited / 3600): Ongoing => ({
  shell: state.ladder.shell,
  from,
  powers: [],
  afford: [],
  early: undefined,
  flicker: [],
  defeats: state.ladder.defeats.length,
  seed: state.map.seed,
});

/** The buildings deployed by kind at `state`: those raised from sites, and those standing, since a building placed on held ground stands at once (progression-map.md, First deployment; #352). */
const used = (state: GameState): ByKind => {
  const out = { ...state.hive.deployed };
  for (const kind of Object.values(state.buildings)) out[kind] += 1;
  return out;
};

/**
 * `ongoing` ended: its bounty, if its shell fell in it (its first defeat
 * after it began, among `now`'s), and what its reliquaries paid and what it
 * deployed, read from `last`, its state at its end (the step before a swarm
 * by itself, whose arrival clears them).
 */
export function ended(ongoing: Ongoing, last: GameState, now: GameState): Omit<Attempt, 'longest'> {
  const { defeats } = now.ladder;
  const fell = defeats.length > ongoing.defeats;
  const bounty = fell ? paid(defeats, ongoing.defeats) : 0;
  const to = fell && now.map.seed !== ongoing.seed ? defeats[ongoing.defeats]!.credited / 3600 : now.credited / 3600;
  const { defeats: _, seed: _seed, ...kept } = ongoing;
  return { ...kept, to, bounty, reliquaries: last.hive.tally.reliquaryJelly, deployed: used(last) };
}
