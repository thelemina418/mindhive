/**
 * The map (spec 02, The map and Formations; spec 06, Shells): a shell's
 * ground, its formation's cells, pointy-top cells in offset rows stored by
 * axial coordinates, keyed `"q,r"`, with the Heart at the origin on every
 * shell. A place off the formation is a gap: not on the map, never beside
 * anything, never crossed. Depth and every distance a rule reads are counted
 * along the ground (`depthOf`, `distance`).
 */
import { D, mul, pow, type Num } from './num';
import { rolls, toSeed } from './rng';
import { TUNING } from './tuning';
import { around, axialOf, HEART, hexDistance, keyOf } from './axial';
import type { Shell } from './shells';

export { axialOf, HEART, hexDistance, keyOf };

export type Side = 'hive' | 'shell';
/** A cell's yield: ×1, or a deposit's ×4 or ×8. It never changes. */
export type Yield = 1 | 4 | 8;

export interface Cell {
  readonly side: Side;
  readonly hold: Num;
  readonly yield: Yield;
  /** Whether the demon on it sleeps under a Lullaby (spec 09, Heroes), which `lulled` keeps with its use. */
  readonly asleep?: true;
}

/** The map as the state keeps it: the seed its deposits were rolled from, and every cell by key. */
export interface ShellMap {
  readonly seed: number;
  readonly cells: Readonly<Record<string, Cell>>;
}

/** A cell's place: its key and axial `q, r`. */
export interface Place {
  readonly key: string;
  readonly q: number;
  readonly r: number;
}

/** A shell's ground, worked out once from its formation: every place, row by row, left to right, the keys on it, its heart, each place's neighbours on it and its depth. */
interface Grid {
  readonly places: readonly Place[];
  readonly onMap: ReadonlySet<string>;
  readonly heart: string;
  /** Read on every step of `play`, so worked out once (`besideOn`). */
  readonly beside: ReadonlyMap<string, readonly string[]>;
  /** Each cell's distance from the Heart along the ground. */
  readonly depth: ReadonlyMap<string, number>;
  /** Each cell's distance along the ground to a cell, by that cell: worked out when first read. */
  readonly toward: Map<string, ReadonlyMap<string, number>>;
  /** Each cell's distance over gaps from a cell asked about (`flight`), kept as it is read. */
  readonly flights: Map<string, Map<string, number>>;
}

/** Each shell's grid, laid out once. */
const GRIDS = new WeakMap<Shell, Grid>();

/** Each cell's distance from `from` along `beside`'s ground. */
function fieldFrom(beside: ReadonlyMap<string, readonly string[]>, from: string): Map<string, number> {
  const field = new Map([[from, 0]]);
  const queue = [from];
  for (let i = 0; i < queue.length; i++) {
    const here = queue[i]!;
    const d = field.get(here)! + 1;
    for (const n of beside.get(here) ?? []) {
      if (field.has(n)) continue;
      field.set(n, d);
      queue.push(n);
    }
  }
  return field;
}

/** `shell`'s grid: its formation's cells. */
function gridOf(shell: Shell): Grid {
  const known = GRIDS.get(shell);
  if (known) return known;
  const { cells, shellHeart } = shell.formation;
  const places = cells.map((key) => ({ key, ...axialOf(key) })).sort((a, b) => a.r - b.r || a.q - b.q);
  const onMap = new Set(cells);
  const beside = new Map(places.map((p) => [p.key, besideOn(onMap, p.key)]));
  const grid = { places, onMap, heart: shellHeart, beside, depth: fieldFrom(beside, HEART), toward: new Map(), flights: new Map() };
  GRIDS.set(shell, grid);
  return grid;
}

/** Every cell of `shell`'s ground, row by row, left to right. */
export const mapCells = (shell: Shell): readonly Place[] => gridOf(shell).places;

/** `shell`'s heart. */
export const heartOf = (shell: Shell): string => gridOf(shell).heart;

/** The cells beside `key` whose keys are in `onMap`. */
const besideOn = (onMap: ReadonlySet<string>, key: string): readonly string[] => around(key).filter((k) => onMap.has(k));

/** The cells beside `key` that are on `shell`'s ground: never across a gap. */
export function neighbours(shell: Shell, key: string): readonly string[] {
  const grid = gridOf(shell);
  return grid.beside.get(key) ?? besideOn(grid.onMap, key);
}

/**
 * A cell's depth on `shell`: its distance from the Heart along the ground,
 * never across a gap (spec 02, Formations, Depth). A key off the ground has
 * none, and reads its straight distance (no rule reads one).
 */
export const depthOf = (shell: Shell, key: string): number => gridOf(shell).depth.get(key) ?? hexDistance(key, HEART);

/** The distance in cells between two cells of `shell` along the ground, never across a gap; straight, as `depthOf`, should either be off it. */
export function distance(shell: Shell, a: string, b: string): number {
  const grid = gridOf(shell);
  if (b === HEART) return depthOf(shell, a);
  let field = grid.toward.get(b);
  if (!field) grid.toward.set(b, (field = grid.onMap.has(b) ? fieldFrom(grid.beside, b) : new Map()));
  return field.get(a) ?? hexDistance(a, b);
}

/** The distance in cells between two cells of `shell` as what flies goes, straight and over gaps (#621): magic, scouts, what an Onager throws, husks, and how far a demon or a Work reaches. */
export function flight(shell: Shell, a: string, b: string): number {
  const { flights } = gridOf(shell);
  let from = flights.get(b);
  if (!from) flights.set(b, (from = new Map()));
  let far = from.get(a);
  if (far === undefined) from.set(a, (far = hexDistance(a, b)));
  return far;
}

/** Each shell's full holds as read, by cell: a shell's holds never change, and reading them was a quarter of a long pace run (#291). */
const FULL_HOLDS = new WeakMap<Shell, Map<string, Num>>();

/** What a Malphas on `shell` multiplies its cell's hold by: its own where play has set it (`holds.malphas`), else `demons.malphas`. */
export const malphasHolds = (shell: Shell): number => shell.holds.malphas ?? TUNING.demons.malphas;

/** A shell cell's full hold on `shell`: `base × growth^depth` (depth along the ground, and none past its heart's: #621), the shell's heart ×`heart`, and a Malphas × `malphasHolds`. */
export function fullShellHold(shell: Shell, key: string): Num {
  let known = FULL_HOLDS.get(shell);
  if (!known) FULL_HOLDS.set(shell, (known = new Map()));
  const cached = known.get(key);
  if (cached) return cached;
  const { base, growth, heart } = shell.holds;
  const hold = mul(base, pow(growth, Math.min(depthOf(shell, key), depthOf(shell, heartOf(shell)))));
  const hearted = key === heartOf(shell) ? mul(hold, heart) : hold;
  const full = (shell.formation.demons ?? []).slice(0, shell.formation.filled).some((d) => d.cell === key && d.kind === 'malphas') ? mul(hearted, malphasHolds(shell)) : hearted;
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
 * Lays out `shell` afresh from `seed` on its formation: the hive holds the
 * Heart and every cell beside it at the hive's hold, every other cell is the
 * shell's at full hold. Every cell but the two hearts and the cells beside
 * the Heart rolls its deposit once, in `mapCells(shell)` order; a deposit the shell's
 * formation fixes (`Formation.deposits`) stands in for its roll. A gap has no
 * cell.
 */
export function layOut(seed: number, shell: Shell): ShellMap {
  const s = toSeed(seed);
  const roll = rolls(s);
  const heart = heartOf(shell);
  const cells: Record<string, Cell> = {};
  for (const { key } of mapCells(shell)) {
    if (depthOf(shell, key) <= 1) {
      cells[key] = { side: 'hive', hold: D(TUNING.holds.hive), yield: 1 };
      continue;
    }
    // A deposit the formation fixes (#305) still takes its roll, so every other cell's deposit is the one this seed always gave it.
    const rolled = key === heart ? 1 : deposit(shell, roll());
    cells[key] = { side: 'shell', hold: fullShellHold(shell, key), yield: shell.formation.deposits?.[key] ?? rolled };
  }
  return { seed: s, cells };
}
