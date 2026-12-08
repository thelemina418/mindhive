/**
 * The map (spec 02, The map; spec 06, Shells): a shell's ground, its columns
 * by its rows of pointy-top cells in an offset grid whose rows sit half a
 * cell right at every other row from the middle one. Cells are stored by
 * axial coordinates, keyed `"q,r"`, with the Heart at the origin (column 0 of
 * the middle row) on every shell, and the shell's heart at the last column of
 * the middle row. Lilith is 15 columns by 9 rows, her heart at `14,0`.
 */
import { D, mul, pow, type Num } from './num';
import { rolls, toSeed } from './rng';
import { TUNING } from './tuning';
import type { Shell } from './shells';

export type Side = 'hive' | 'shell';
/** A cell's yield: ×1, or a deposit's ×4 or ×8. It never changes. */
export type Yield = 1 | 4 | 8;

export interface Cell {
  readonly side: Side;
  readonly hold: Num;
  readonly yield: Yield;
}

/** The map as the state keeps it: the seed its deposits were rolled from, and every cell by key. */
export interface ShellMap {
  readonly seed: number;
  readonly cells: Readonly<Record<string, Cell>>;
}

/** A cell's place: its key, axial `q, r`, and offset `col, row` on its shell's ground. */
export interface Place {
  readonly key: string;
  readonly q: number;
  readonly r: number;
  readonly col: number;
  readonly row: number;
}

/** A shell's grid, by its size alone: every place, row by row, left to right, the keys on it, the shell's heart, and each place's neighbours on it. */
interface Grid {
  readonly places: readonly Place[];
  readonly onMap: ReadonlySet<string>;
  readonly heart: string;
  /** Read on every step of `play`, so worked out once (`besideOn`). */
  readonly beside: ReadonlyMap<string, readonly string[]>;
}

/** The axial key of the Heart, the origin of every shell's grid. */
export const HEART = '0,0';

export const keyOf = (q: number, r: number): string => `${q},${r}`;

/** Each key's coordinates as parsed: parsing was a fifth of a long pace run (#291). */
const AXIAL = new Map<string, { readonly q: number; readonly r: number }>();

/** The axial coordinates of a key. */
export function axialOf(key: string): { readonly q: number; readonly r: number } {
  const known = AXIAL.get(key);
  if (known) return known;
  const [q, r] = key.split(',').map(Number);
  const axial = { q: q!, r: r! };
  AXIAL.set(key, axial);
  return axial;
}


/** The place at `col, row` on a grid whose Heart is on row `middle`: axial r is the row less it. */
function place(col: number, row: number, middle: number): Place {
  const r = row - middle;
  const q = col - Math.floor(r / 2);
  return { key: keyOf(q, r), q, r, col, row };
}

/** Each shell's grid, laid out once. */
const GRIDS = new WeakMap<Shell, Grid>();

/** `shell`'s grid, of its columns by its rows. */
function gridOf(shell: Shell): Grid {
  const known = GRIDS.get(shell);
  if (known) return known;
  const { columns, rows } = shell;
  const middle = Math.floor(rows / 2);
  const places = Array.from({ length: rows }, (_, row) => Array.from({ length: columns }, (_, col) => place(col, row, middle))).flat();
  const onMap = new Set(places.map((p) => p.key));
  const grid = { places, onMap, heart: place(columns - 1, middle, middle).key, beside: new Map(places.map((p) => [p.key, besideOn(onMap, p.key)])) };
  GRIDS.set(shell, grid);
  return grid;
}

/** Every cell of `shell`'s ground, row by row, left to right. */
export const mapCells = (shell: Shell): readonly Place[] => gridOf(shell).places;

/** `shell`'s heart: the last column of the middle row. */
export const heartOf = (shell: Shell): string => gridOf(shell).heart;

const STEPS = [
  [1, 0],
  [1, -1],
  [0, -1],
  [-1, 0],
  [-1, 1],
  [0, 1],
] as const;

/** The cells beside `key` whose keys are in `onMap`. */
function besideOn(onMap: ReadonlySet<string>, key: string): readonly string[] {
  const { q, r } = axialOf(key);
  return STEPS.map(([dq, dr]) => keyOf(q + dq, r + dr)).filter((k) => onMap.has(k));
}

/** The cells beside `key` that are on `shell`'s ground. */
export function neighbours(shell: Shell, key: string): readonly string[] {
  const grid = gridOf(shell);
  return grid.beside.get(key) ?? besideOn(grid.onMap, key);
}

/** The distance in cells between two keys. */
export function distance(a: string, b: string): number {
  const x = axialOf(a);
  const y = axialOf(b);
  const dq = x.q - y.q;
  const dr = x.r - y.r;
  return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2;
}

/** A cell's depth: its distance in cells from the Heart, the same on every shell's grid. */
export const depthOf = (key: string): number => distance(key, HEART);

/** Each shell's full holds as read, by cell: a shell's holds never change, and reading them was a quarter of a long pace run (#291). */
const FULL_HOLDS = new WeakMap<Shell, Map<string, Num>>();

/** A shell cell's full hold on `shell`: `base × growth^depth`, and the shell's heart ×`heart`. */
export function fullShellHold(shell: Shell, key: string): Num {
  let known = FULL_HOLDS.get(shell);
  if (!known) FULL_HOLDS.set(shell, (known = new Map()));
  const cached = known.get(key);
  if (cached) return cached;
  const { base, growth, heart } = shell.holds;
  const hold = mul(base, pow(growth, depthOf(key)));
  const full = key === heartOf(shell) ? mul(hold, heart) : hold;
  known.set(key, full);
  return full;
}


/** Rolls a deposit on `shell`: ×8 at `x8`, ×4 at `x4`, else ×1. */
function deposit(shell: Shell, roll: number): Yield {
  const { x8, x4 } = shell.deposits;
  if (roll < x8) return 8;
  if (roll < x8 + x4) return 4;
  return 1;
}

/**
 * Lays out `shell` afresh from `seed`: the hive holds the Heart and every
 * cell beside it at the hive's hold, every other cell is the shell's at full
 * hold. Every cell but the two hearts and the cells beside the Heart rolls
 * its deposit once, in `mapCells(shell)` order.
 */
export function layOut(seed: number, shell: Shell): ShellMap {
  const s = toSeed(seed);
  const roll = rolls(s);
  const heart = heartOf(shell);
  const cells: Record<string, Cell> = {};
  for (const { key } of mapCells(shell)) {
    if (depthOf(key) <= 1) {
      cells[key] = { side: 'hive', hold: D(TUNING.holds.hive), yield: 1 };
      continue;
    }
    cells[key] = { side: 'shell', hold: fullShellHold(shell, key), yield: key === heart ? 1 : deposit(shell, roll()) };
  }
  return { seed: s, cells };
}
