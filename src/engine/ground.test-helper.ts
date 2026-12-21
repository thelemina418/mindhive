/** Test helper: games whose ground is set by hand, for layouts and broods no play reaches. */
import { HEART, heartOf, initialState, TOP_LEVEL, mapCells, shellById, type Cell, type GameState, type HiveLife, type ShellId } from './engine';
import { D, type Num } from './num';
import { acted } from './cadence.test-helper';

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

/** `shell` (seed 5) with the hive holding every cell but its heart, each built up to the top level, and her heart struck down to a hold of 0.01: the soldiers take it outright in the first second played. */
export function lastCell(shell: ShellId = 'lilith'): GameState {
  const heart = heartOf(shellById(shell));
  const places = mapCells(shellById(shell));
  const cells: Record<string, Partial<Cell>> = Object.fromEntries(places.map(({ key }) => [key, key === heart ? { hold: D(0.01) } : { side: 'hive', yield: 1 }]));
  const s = crafted(cells, 400, shell);
  return { ...s, levels: Object.fromEntries(places.filter(({ key }) => key !== heart && key !== HEART).map(({ key }) => [key, { level: TOP_LEVEL, work: 0 }])) };
}

/** `state` with every held cell but the Heart built up to the top level, set by hand: the Heart's warmth carried far out, as play reaches only over hours. */
export const builtUp = (state: GameState): GameState => ({
  ...state,
  levels: Object.fromEntries(Object.keys(state.map.cells).filter((k) => k !== HEART && state.map.cells[k]!.side === 'hive').map((k) => [k, { level: TOP_LEVEL, work: 0 }])),
});

/** `state` with `keys` held by the hive too, set by hand: ground a hive that stalls (#340) won't take in a test's time. */
export const alsoHeld = (state: GameState, ...keys: string[]): GameState => ({
  ...state,
  map: { ...state.map, cells: { ...state.map.cells, ...Object.fromEntries(keys.map((k) => [k, { ...state.map.cells[k]!, side: 'hive' as const }])) } },
});

/** `state` with one more cell hers, its last held in key order (at `hold`, where given): her heart falls before her every cell is taken, so the fall is not her completion. */
export const oneMoreHers = (state: GameState, hold?: Num): GameState => {
  const key = Object.keys(state.map.cells).filter((k) => k !== HEART && state.map.cells[k]!.side === 'hive').at(-1)!;
  const cell = state.map.cells[key]!;
  return { ...state, map: { ...state.map, cells: { ...state.map.cells, [key]: { ...cell, side: 'shell', hold: hold ?? cell.hold } } } };
};

/** `state` with no shell scouted, through the Tree's action: it stays on her when her heart falls, and completes her (spec 06, Completion). */
export const unscouted = (state: GameState): GameState => acted(state, { type: 'scout', shell: null, at: state.clock ?? 0 });
