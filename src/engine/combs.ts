/**
 * Combs (spec 04, Combs): every held deposit's own build-up,
 * raised in tending by giving up workers to it, with no top level. A cell
 * the shell takes back keeps its comb; the swarm clears them all (`attempt`). The
 * numbers are `comb-levels.ts`'s. Pure.
 */
import { bees } from './training';
import { HEART } from './map';
import { combAsks, combHoney, combIn } from './comb-levels';
import { D, fmt } from './num';
import type { GameState } from './state';

/** The comb level of the deposit on `key` now. */
export const combOf = (state: Pick<GameState, 'combs'>, key: string): number => combIn(state.combs, key);

/** Every held deposit's comb level, by cell: the same object until a comb changes. */
export const combsHeld = (state: Pick<GameState, 'combs'>): GameState['combs'] => state.combs;

/** Whether `key` is a deposit the hive holds: a held cell of yield above 1, never the Heart. */
export const heldDeposit = (state: Pick<GameState, 'map'>, key: string): boolean => key !== HEART && state.map.cells[key]?.side === 'hive' && state.map.cells[key].yield > 1;

/** The workers the comb on `key` asks for its next level now (`combAsks`). */
export const combAsksOn = (state: Pick<GameState, 'combs'>, key: string): number => combAsks(combOf(state, key));

/** Whether the comb on `cell` may be raised a level: a held deposit, and the hive's workers at least what the level asks there. */
export const mayRaiseComb = (state: GameState, cell: string): boolean => heldDeposit(state, cell) && bees(state).workers >= combAsksOn(state, cell);

/** `state` with the comb on `cell` a level higher, its workers given up on the spot: they leave the hive, and no honey is spent. */
export const raiseComb = (state: GameState, cell: string): GameState => ({
  ...state,
  combs: { ...state.combs, [cell]: combOf(state, cell) + 1 },
  hive: { ...state.hive, brood: state.hive.brood - combAsksOn(state, cell) },
});

/** A multiplier to three figures: `1.69`, `2.2`, `190`. */
const timesOf = (n: number): string => (n >= 1000 ? fmt(D(n)) : String(Number(n.toPrecision(3))));

/** A deposit's comb as the Inspector reads it: `Comb · level 2 · honey ×1.69 · next: 34 workers`. */
export const combLine = (state: GameState, key: string): string => {
  const level = combOf(state, key);
  return `Comb · level ${level} · honey ×${timesOf(combHoney(level))} · next: ${fmt(D(combAsksOn(state, key)))} workers`;
};
