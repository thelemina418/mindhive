/**
 * Combs (spec 04, Combs and propolis): every held deposit's own build-up,
 * raised in tending by giving up workers to it, with no top level. A cell
 * she takes back keeps its comb; the swarm clears them all (`attempt`). The
 * numbers are `comb-levels.ts`'s. Pure.
 */
import { bees } from './caste-mix';
import { combAsks, combHoney, combIn } from './comb-levels';
import { HEART } from './map';
import type { GameState } from './state';

/** The comb level of the deposit on `key` now. */
export const combOf = (state: Pick<GameState, 'combs'>, key: string): number => combIn(state.combs, key);

/** Whether `key` is a deposit the hive holds: a held cell of yield above 1, never the Heart. */
export const heldDeposit = (state: Pick<GameState, 'map'>, key: string): boolean => {
  const cell = state.map.cells[key];
  return key !== HEART && cell?.side === 'hive' && cell.yield > 1;
};

/** Whether the comb on `cell` may be raised a level: a held deposit, and the hive's workers at least what the level asks. */
export const mayRaiseComb = (state: GameState, cell: string): boolean => heldDeposit(state, cell) && bees(state).workers >= combAsks(combOf(state, cell));

/** `state` with the comb on `cell` a level higher, its workers given up on the spot: they leave the hive, and no honey is spent. */
export function raiseComb(state: GameState, cell: string): GameState {
  const level = combOf(state, cell);
  return { ...state, combs: { ...state.combs, [cell]: level + 1 }, hive: { ...state.hive, brood: state.hive.brood - combAsks(level) } };
}

/** A deposit's comb as the Inspector reads it: `Comb · level 2 · honey ×5 · next: 20 workers`. */
export const combLine = (state: Pick<GameState, 'combs'>, key: string): string => {
  const level = combOf(state, key);
  return `Comb · level ${level} · honey ×${combHoney(level)} · next: ${combAsks(level)} workers`;
};
