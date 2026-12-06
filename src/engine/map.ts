/**
 * The map (spec 02, The map): Lilith's ground, 15 columns by 9 rows of
 * pointy-top cells in an offset grid whose odd rows sit half a cell right.
 * Cells are stored by axial coordinates, keyed `"q,r"`, with the Heart at the
 * origin (column 0, row 4) and Lilith's heart at column 14, row 4.
 */
import { D, mul, pow, type Num } from './num';
import { rolls, toSeed } from './rng';
import { TUNING } from './tuning';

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

/** A cell's place: its key, axial `q, r`, and offset `col, row` on Lilith's ground. */
export interface Place {
  readonly key: string;
  readonly q: number;
  readonly r: number;
  readonly col: number;
  readonly row: number;
}

const COLUMNS = 15;
const ROWS = 9;
/** The Heart's row: axial r is the row less this. */
const HEART_ROW = 4;

export const keyOf = (q: number, r: number): string => `${q},${r}`;

/** The axial coordinates of a key. */
export function axialOf(key: string): { q: number; r: number } {
  const [q, r] = key.split(',').map(Number);
  return { q: q!, r: r! };
}

function place(col: number, row: number): Place {
  const r = row - HEART_ROW;
  const q = col - Math.floor(r / 2);
  return { key: keyOf(q, r), q, r, col, row };
}

/** Every cell of Lilith's ground, row by row, left to right. */
const PLACES: readonly Place[] = Array.from({ length: ROWS }, (_, row) => Array.from({ length: COLUMNS }, (_, col) => place(col, row))).flat();

export const HEART = place(0, HEART_ROW).key;
export const LILITH_HEART = place(COLUMNS - 1, HEART_ROW).key;

export const mapCells = (): readonly Place[] => PLACES;

/** Every cell's key on Lilith's ground. */
const ON_MAP = new Set(PLACES.map((p) => p.key));
const STEPS = [
  [1, 0],
  [1, -1],
  [0, -1],
  [-1, 0],
  [-1, 1],
  [0, 1],
] as const;

/** The cells beside `key` that are on the map. */
export function neighbours(key: string): readonly string[] {
  const { q, r } = axialOf(key);
  return STEPS.map(([dq, dr]) => keyOf(q + dq, r + dr)).filter((k) => ON_MAP.has(k));
}

/** The distance in cells between two keys. */
export function distance(a: string, b: string): number {
  const x = axialOf(a);
  const y = axialOf(b);
  const dq = x.q - y.q;
  const dr = x.r - y.r;
  return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2;
}

/** A cell's depth: its distance in cells from the Heart. */
export const depthOf = (key: string): number => distance(key, HEART);

/** A shell cell's full hold: `shell × growth^depth`, and Lilith's heart ×`shellHeart`. */
export function fullShellHold(key: string): Num {
  const { shell, growth, shellHeart } = TUNING.holds;
  const hold = mul(shell, pow(growth, depthOf(key)));
  return key === LILITH_HEART ? mul(hold, shellHeart) : hold;
}

/** Rolls a deposit: ×8 at `x8`, ×4 at `x4`, else ×1. */
function deposit(roll: number): Yield {
  const { x8, x4 } = TUNING.deposits;
  if (roll < x8) return 8;
  if (roll < x8 + x4) return 4;
  return 1;
}

/**
 * Lays out Lilith afresh from `seed`: the hive holds the Heart and every cell
 * beside it at the hive's hold, every other cell is the shell's at full hold.
 * Every cell but the two hearts and the cells beside the Heart rolls its
 * deposit once, in `mapCells()` order.
 */
export function layOut(seed: number): ShellMap {
  const s = toSeed(seed);
  const roll = rolls(s);
  const cells: Record<string, Cell> = {};
  for (const { key } of PLACES) {
    const depth = depthOf(key);
    if (depth <= 1) {
      cells[key] = { side: 'hive', hold: D(TUNING.holds.hive), yield: 1 };
      continue;
    }
    cells[key] = { side: 'shell', hold: fullShellHold(key), yield: key === LILITH_HEART ? 1 : deposit(roll()) };
  }
  return { seed: s, cells };
}
