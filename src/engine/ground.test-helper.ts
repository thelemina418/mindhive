/** Test helper: games whose ground is set by hand, for layouts and broods no play reaches. */
import { heartOf, initialState, shellById, TUNING, type Cell, type GameState, type HiveLife, type ShellId } from './engine';

/** Lilith, the first shell, which a new game attempts. */
export const LILITH = shellById('lilith');

/** Lilith's heart, at column 14 of her middle row. */
export const LILITH_HEART = heartOf(LILITH);

/** A brood of `brood` bees cast as chunk 03 cast them: soldiers the floor of 35% of the whole bees, workers the rest. */
export const broodOf = (brood: number): Pick<HiveLife, 'brood' | 'soldierBrood'> => ({ brood, soldierBrood: Math.floor(Math.floor(brood) * TUNING.castes.soldiers) });

/**
 * A new game (seed 5) on `shell` (Lilith unless named) with the cells given
 * set by hand and `brood` bees: a layout play doesn't reach from a new game,
 * a brood below the 400 one starts with, or a shell no play reaches yet.
 */
export function crafted(cells: Record<string, Partial<Cell>>, brood = 20, shell: ShellId = 'lilith'): GameState {
  const s = initialState(5, shell);
  const all = { ...s.map.cells };
  for (const [k, c] of Object.entries(cells)) all[k] = { ...all[k]!, ...c };
  return { ...s, map: { ...s.map, cells: all }, hive: { ...s.hive, ...broodOf(brood) } };
}

/** The keys the hive holds, sorted. */
export const held = (s: GameState): string[] =>
  Object.keys(s.map.cells)
    .filter((k) => s.map.cells[k]!.side === 'hive')
    .sort();
