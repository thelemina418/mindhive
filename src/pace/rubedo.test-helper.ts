/** Test helpers for the pace players' Rubedo rules: a laid-out hive founded in Rubedo. */
import { cellsWithin, generateHive, keyOf, ring, type CellKey, type GameState } from '../engine/engine';
import { ABYSS_JELLY, ALL_UNSEALED, citrinitasState } from '../engine/abyss.test-helper';
import { LEVEL_7, SUN_LEVEL_7 } from './citrinitas.test-helper';
import { PLAYERS } from './registry';

/**
 * A Rubedo game (seed 1, four swarms, the Abyss crossed) in a hive founded
 * in Rubedo, with every cell within ring 4 open, ☉ and ☽ at level 7, ♄ at
 * level 1, and the allowance laid out by the plain player's placement: as a
 * hive the player has conquered out to ring 4. `planetTime` adds to those levels.
 */
export function openToRing4(planetTime: GameState['planetTime'] = {}): GameState {
  const s = { ...citrinitasState(), swarms: 4, abyssCrossed: true };
  const hive = generateHive(s.seed, 4, ALL_UNSEALED, ABYSS_JELLY, true);
  const open: Record<CellKey, { kind: 'open' }> = {};
  for (const c of cellsWithin(4)) if (ring(c) > 0) open[keyOf(c)] = { kind: 'open' };
  const state: GameState = {
    ...s,
    planetTime: { Sun: SUN_LEVEL_7, Moon: LEVEL_7, Saturn: 3600, ...planetTime },
    hive: { ...hive, cells: { ...hive.cells, ...open }, conquered: Object.keys(open) },
  };
  return PLAYERS.plain.find((m) => m.id === 'place-on-joined-cells')!.tend(state, 0);
}
