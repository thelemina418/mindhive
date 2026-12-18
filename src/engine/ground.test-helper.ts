/** Test helper: games whose ground is set by hand, for layouts and broods no play reaches. */
import { heartOf, initialState, mapCells, shellById, type Cell, type GameState, type HiveLife, type ShellId } from './engine';
import { D } from './num';

/** Lilith, the shell most tests play on (a new game attempts Propylaia, #305). */
export const LILITH = shellById('lilith');

/** Lilith's heart, at column 14 of her middle row. */
export const LILITH_HEART = heartOf(LILITH);

/** A brood of `brood` bees with no builders or nurses kept: every bee a worker or a soldier, by the soldiers' share. */
export const broodOf = (brood: number): Pick<HiveLife, 'brood' | 'builders' | 'nurses'> => ({ brood, builders: 0, nurses: 0 });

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

/** `shell` (seed 5) with the hive holding every cell but its heart, struck down to a hold of 1: it falls in the first second played. */
export function lastCell(shell: ShellId = 'lilith'): GameState {
  const heart = heartOf(shellById(shell));
  const cells: Record<string, Partial<Cell>> = Object.fromEntries(mapCells(shellById(shell)).map(({ key }) => [key, key === heart ? { hold: D(1) } : { side: 'hive', yield: 1 }]));
  return crafted(cells, 400, shell);
}

/** `state` with `keys` held by the hive too, set by hand: ground a hive that stalls (#340) won't take in a test's time. */
export const alsoHeld = (state: GameState, ...keys: string[]): GameState => ({
  ...state,
  map: { ...state.map, cells: { ...state.map.cells, ...Object.fromEntries(keys.map((k) => [k, { ...state.map.cells[k]!, side: 'hive' as const }])) } },
});
