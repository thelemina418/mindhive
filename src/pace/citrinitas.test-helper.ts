/** Test helpers for the pace players' Citrinitas rules: a laid-out Citrinitas hive with the Abyss in reach. */
import { cellsWithin, hexOf, keyOf, levelThreshold, neighbours, ring, type CellKey, type GameState, type Hex } from '../engine/engine';
import { citrinitasState } from '../engine/abyss.test-helper';
import { PLAYERS } from './registry';

/** Credited seconds that put a planet other than ☉ at level 7 (17h), where its third variety comes. */
export const LEVEL_7 = 17 * 3600;

/** Credited seconds that put ☉ at level 7, by its own table (spec 14). */
export const SUN_LEVEL_7 = levelThreshold(7, 'Sun') * 3600;

/**
 * A Citrinitas game (seed 1, three swarms) with every cell within ring 4
 * open, ☉ and ☽ at level 7, and the allowance laid out by the plain player's
 * placement: as a hive the player has conquered out to the Abyss.
 */
export function openToTheAbyss(): GameState {
  const s = citrinitasState();
  const open: Record<CellKey, { kind: 'open' }> = {};
  for (const c of cellsWithin(4)) if (ring(c) > 0) open[keyOf(c)] = { kind: 'open' };
  const state: GameState = {
    ...s,
    planetTime: { Sun: SUN_LEVEL_7, Moon: LEVEL_7 },
    hive: { ...s.hive, cells: { ...s.hive.cells, ...open }, conquered: Object.keys(open) },
  };
  return PLAYERS.plain.find((m) => m.id === 'place-on-joined-cells')!.tend(state, 0);
}

/** The Supernals sanctum's cell. */
export const supernals = (state: GameState): Hex => hexOf(state.hive.sanctums.Supernals!);

/** The ring-4 cells beside the Supernals sanctum. */
export const besideTheAbyss = (state: GameState): Hex[] => neighbours(supernals(state)).filter((c) => ring(c) === 4);
