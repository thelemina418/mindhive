/**
 * Combs (spec 04, Combs and propolis): every held deposit's own build-up,
 * raised in tending by giving up workers to it, with no top level. A cell
 * she takes back keeps its comb; the swarm clears them all (`attempt`). The
 * numbers are `comb-levels.ts`'s. Pure.
 */
import { bees } from './caste-mix';
import { combAsks, combHoney, combIn } from './comb-levels';
import { isDeposit, rulesNow } from './talisman-rules';
import { reachOf } from './talismans';
import { ownFactor } from './blessings';
import { shellOf } from './shells';
import { TUNING } from './tuning';
import { pathsOf } from './paths';
import { virtueRank } from './virtues';
import type { GameState } from './state';

/** The comb level of the deposit on `key` now. */
export const combOf = (state: Pick<GameState, 'combs'>, key: string): number => combIn(state.combs, key);

/** Every held deposit's comb level, by cell: the same object until a comb changes. */
export const combsHeld = (state: Pick<GameState, 'combs'>): GameState['combs'] => state.combs;

/** Whether `key` is a deposit the hive holds: a held cell of yield above 1, or one ♀'s 2-point talisman works as a deposit (spec 07, #428), never the Heart. */
export const heldDeposit = (state: Pick<GameState, 'map' | 'talismans' | 'ladder' | 'session'>, key: string): boolean =>
  state.map.cells[key]?.side === 'hive' && isDeposit(state.map.cells, rulesNow(state).deposits, key);

/** The workers the comb on `key` asks for its next level now: `combAsks`, a fifth fewer for each of ♀'s talismans reaching it (spec 04, ♀; ×`own` in its habit's session), rounded up, never below 1. */
export function combAsksOn(state: Pick<GameState, 'combs' | 'talismans' | 'ladder' | 'map'> & Partial<Pick<GameState, 'session' | 'habits'>>, key: string): number {
  const n = reachOf(shellOf(state), state.talismans, 'Venus').get(key) ?? 0;
  const fewer = Math.max(0, 1 - TUNING.talismans.venus * ownFactor(state, 'Venus') * n);
  return Math.max(1, Math.ceil(combAsks(combOf(state, key)) * fewer - 1e-9));
}

/** Whether the comb on `cell` may be raised a level: a held deposit, and the hive's workers at least what the level asks there. */
export const mayRaiseComb = (state: GameState, cell: string): boolean => heldDeposit(state, cell) && bees(state).workers >= combAsksOn(state, cell);

/** `state` with the comb on `cell` a level higher, its workers given up on the spot: they leave the hive, and no honey is spent. Under Kaph the raising hatches Largitas's bees on the deposit, soldiers under Teth (spec 06, The paths' virtues). */
export function raiseComb(state: GameState, cell: string): GameState {
  const level = combOf(state, cell);
  const paths = pathsOf(state);
  const born = paths.has('kaph') ? virtueRank(state, 'largitas') : 0;
  const sworn = state.hive.sworn + (paths.has('teth') ? born : 0);
  return { ...state, combs: { ...state.combs, [cell]: level + 1 }, hive: { ...state.hive, brood: state.hive.brood - combAsksOn(state, cell) + born, sworn } };
}

/** A deposit's comb as the Inspector reads it: `Comb · level 2 · honey ×5 · next: 20 workers`. */
export const combLine = (state: GameState, key: string): string => {
  const level = combOf(state, key);
  return `Comb · level ${level} · honey ×${combHoney(level)} · next: ${combAsksOn(state, key)} workers`;
};
