/**
 * A shell's formation (spec 02, Formations; #304): the shape of its ground as
 * a set of cells, with the Heart's cell and the shell's heart's cell. A cell not in
 * the set is a gap: not ground, held by no one, never crossed. Depth is
 * measured along the ground, as a path from the Heart, not as straight hex
 * distance. Each shell carries its own (`shells.ts`), and the map lays out from
 * it (`map.ts`).
 */
import { HEART, around, axialOf, keyOf } from './axial';

export interface Formation {
  /** Every cell of the ground, axial keys `"q,r"`, row by row (r), then left to right (q). */
  readonly cells: readonly string[];
  /** The Heart's cell: the axial origin, `HEART`, on every formation. */
  readonly hiveHeart: string;
  /** The shell's heart's cell. */
  readonly shellHeart: string;
  /** Deposits fixed by the formation, by cell (#305): laid out at this yield on every seed; every other cell rolls. Absent when none. */
  readonly deposits?: Readonly<Record<string, 4 | 8>>;
  /** The shell's demon sites, in order (spec 02, Demons; GLOSSARY.md, Demon site): each a cell of the shell's and the kind that stands there, drawn once. The first Aeon fills the first `filled`. Absent when none. */
  readonly demons?: readonly DemonSite[];
  /** How many of `demons` the first Aeon fills, from the first: every one when absent. */
  readonly filled?: number;
  /** The shell's regions (spec 09, The two arms; GLOSSARY.md, Class): the class of each cell that is not Plain, by cell. Absent when every cell is; the heart's is a rule's (`classOf`), not drawn. */
  readonly classes?: Readonly<Record<string, CellClass>>;
  /** The shell's pollen cells (spec 09, Pollen and abilities), drawn once; absent where they are rolled (`pollen.ts`). */
  readonly pollen?: readonly string[];
}

/** A cell's class (GLOSSARY.md, Class): the name of its two ratings (`TUNING.classes`). */
export type CellClass = 'plain' | 'stone' | 'veiled' | 'bulwark' | 'shrouded' | 'guarded';

/** A demon's kind (GLOSSARY.md, Demon; spec 02, The shells' demons): Malphas, Bael and Buer, which any shell may hold, and the seven planets' shells' own, Vepar, Amdusias, Valefor, Focalor, Halphas, Raum and Vinea. */
export type DemonKind = 'malphas' | 'bael' | 'buer' | 'vepar' | 'amdusias' | 'valefor' | 'focalor' | 'halphas' | 'raum' | 'vinea';

/** A demon site: a cell of the shell's formation and the kind of demon that stands there once its place in the list is filled. */
export interface DemonSite {
  readonly cell: string;
  readonly kind: DemonKind;
}

/** `kinds` by cell as a formation's demon sites, in the order written: a short way to write a list. */
export const sites = (kinds: Readonly<Record<string, DemonKind>>): DemonSite[] => Object.entries(kinds).map(([cell, kind]) => ({ cell, kind }));

export { around };

/** Row by row, then left to right: a formation's cells' order. */
export const byRow = (a: string, b: string): number => {
  const [x, y] = [axialOf(a), axialOf(b)];
  return x.r - y.r || x.q - y.q;
};

/**
 * A formation drawn as hex art. Each string is a row of pointy-top cells,
 * two characters to a cell, each row offset half a cell from the next: on
 * the Heart's row and every second row from it a cell sits an even number of
 * characters from the Heart, on the rows between an odd number. `o` is ground, `H` the
 * Heart, `@` the shell's heart, `4` or `8` ground with a deposit of that
 * yield fixed on it; a space or `.` is a gap. A character off its
 * row's parity throws, so a slip in the drawing can't pass for a cell.
 */
export function drawn(art: readonly string[]): Formation {
  const heartRow = art.findIndex((row) => row.includes('H'));
  if (heartRow < 0) throw new Error('formation: no Heart (H)');
  const heartCol = art[heartRow]!.indexOf('H');
  const cells: string[] = [];
  let shellHeart: string | null = null;
  const deposits: Record<string, 4 | 8> = {};
  art.forEach((row, i) => {
    const r = i - heartRow;
    [...row].forEach((ch, p) => {
      if (ch === ' ' || ch === '.') return;
      if (!'oH@48'.includes(ch)) throw new Error(`formation: row ${i}, character ${p}: '${ch}' is not o, H, @, 4, 8, . or a space`);
      if ((p - heartCol - r) % 2 !== 0) throw new Error(`formation: row ${i}, character ${p}: off the row's half-cell offset`);
      // Two characters a cell, odd rows half a cell right: x in half-cells is 2q + r.
      const key = keyOf((p - heartCol - r) / 2, r);
      cells.push(key);
      if (ch === '4' || ch === '8') deposits[key] = Number(ch) as 4 | 8;
      if (ch === '@') {
        if (shellHeart !== null) throw new Error('formation: two shell hearts (@)');
        shellHeart = key;
      }
    });
  });
  if (shellHeart === null) throw new Error('formation: no shell heart (@)');
  const shape = { cells: cells.sort(byRow), hiveHeart: HEART, shellHeart };
  return Object.keys(deposits).length > 0 ? { ...shape, deposits } : shape;
}

/** The letters regions are drawn in. */
const REGION: Readonly<Record<string, CellClass>> = { s: 'stone', v: 'veiled', b: 'bulwark', u: 'shrouded', g: 'guarded' };

/** The cells drawn as `letter`, over a formation's own art. */
const lettered = (art: readonly string[], letter: string): readonly string[] => {
  const { cells, hiveHeart, shellHeart } = drawn(art.map((row) => row.replace(/[a-z]/g, (ch) => (ch === letter ? 'o' : '.'))));
  return cells.filter((key) => key !== hiveHeart && key !== shellHeart);
};

/** The pollen cells of a formation, drawn over its own art as `p`. */
export const flowers = (art: readonly string[]): readonly string[] => lettered(art, 'p');

/** The classes of a formation's cells, drawn over its own art: `s` Stone, `v` Veiled, `b` Bulwark, `u` Shrouded and `g` Guarded in place of an `o`, and the rest as `drawn` has it. */
export function regions(art: readonly string[]): Readonly<Record<string, CellClass>> {
  const out: Record<string, CellClass> = {};
  for (const [letter, name] of Object.entries(REGION)) for (const key of lettered(art, letter)) out[key] = name;
  return out;
}

/**
 * The ground every shell had before #304: `columns` by `rows` of offset rows,
 * each row half a cell right of the one above from the middle one, the Heart
 * at column 0 of the middle row and the shell's heart at its last column. An attempt
 * saved on it plays on from it (`shells.ts`, `groundOf`).
 */
export function rectangle(columns: number, rows: number): Formation {
  const middle = Math.floor(rows / 2);
  const at = (col: number, row: number): string => keyOf(col - Math.floor((row - middle) / 2), row - middle);
  const cells = Array.from({ length: rows }, (_, row) => Array.from({ length: columns }, (_, col) => at(col, row))).flat();
  return { cells, hiveHeart: HEART, shellHeart: at(columns - 1, middle) };
}

/** `formation` drawn back as hex art, one string a row, with `mark(key)` for each cell (default `o`, `H`, `@`, a fixed deposit's yield). */
export function art(formation: Formation, mark?: (key: string) => string): string[] {
  const at = formation.cells.map(axialOf);
  const xs = at.map(({ q, r }) => 2 * q + r);
  const [x0, r0, r1] = [Math.min(...xs), Math.min(...at.map((a) => a.r)), Math.max(...at.map((a) => a.r))];
  const rows = Array.from({ length: r1 - r0 + 1 }, () => [] as string[]);
  for (const key of formation.cells) {
    const { q, r } = axialOf(key);
    const row = rows[r - r0]!;
    const p = 2 * q + r - x0;
    while (row.length < p) row.push(' ');
    row[p] = mark?.(key) ?? (key === formation.hiveHeart ? 'H' : key === formation.shellHeart ? '@' : String(formation.deposits?.[key] ?? 'o'));
  }
  return rows.map((row) => row.join(''));
}

/** The cells beside `key` on `formation`'s ground: never a gap. */
export function besideOn(ground: ReadonlySet<string>, key: string): string[] {
  return around(key).filter((k) => ground.has(k));
}

/**
 * Each cell's depth on `formation`: the fewest steps from the Heart along its
 * ground, never across a gap. A cell no path reaches has none (it is left out).
 */
export function depthsOn(formation: Formation): Map<string, number> {
  const ground = new Set(formation.cells);
  const depth = new Map([[formation.hiveHeart, 0]]);
  const queue = [formation.hiveHeart];
  for (let i = 0; i < queue.length; i++) {
    const here = queue[i]!;
    for (const n of besideOn(ground, here)) {
      if (depth.has(n)) continue;
      depth.set(n, depth.get(here)! + 1);
      queue.push(n);
    }
  }
  return depth;
}

/**
 * The glance (spec 02, Formations): a formation is the right size when, fitted
 * to the map at 1280 × 800, every cell is at least `cellPx` across, so each
 * cell's marks read. `map` is the map's box there and `pad` the fitted
 * frame's padding round the cells' centres, in cell radii (`ShellMap.tsx`'s
 * `PAD`). Measured before #304: Lilith's 15 × 9 rectangle fit at 57 px a
 * cell, Gha'agsheblah's 25 × 15 at 35 and Choronzon's 41 × 23 at 22.
 */
export const GLANCE = { map: { width: 910, height: 624 }, pad: 1.2, cellPx: 44 } as const;

/** How wide a cell of `formation` is drawn, in px, fitted to the map at 1280 × 800 (`GLANCE`). */
export function cellPxAtFit(formation: Formation): number {
  const at = formation.cells.map(axialOf);
  // In cell radii: a centre sits √3·(q + r/2) across and 1.5·r down.
  const xs = at.map(({ q, r }) => Math.sqrt(3) * (q + r / 2));
  const ys = at.map(({ r }) => 1.5 * r);
  const width = Math.max(...xs) - Math.min(...xs) + 2 * GLANCE.pad;
  const height = Math.max(...ys) - Math.min(...ys) + 2 * GLANCE.pad;
  const pxPerRadius = Math.min(GLANCE.map.width / width, GLANCE.map.height / height);
  return Math.sqrt(3) * pxPerRadius;
}

/** Why `formation` breaks a rule every formation keeps (spec 02, Formations), or null when it keeps them all. */
export function flaw(formation: Formation): string | null {
  const ground = new Set(formation.cells);
  if (ground.size !== formation.cells.length) return 'a cell is listed twice';
  if (formation.hiveHeart !== HEART) return 'the Heart is not at the origin';
  if (!ground.has(HEART) || !ground.has(formation.shellHeart)) return 'a heart is off the ground';
  const beside = besideOn(ground, HEART).sort(byRow);
  if (beside.join(' ') !== ['1,-1', '1,0', '0,1'].join(' ')) return `the Heart's ground beside it is ${beside.join(' ')}, not its three cells east`;
  const depths = depthsOn(formation);
  if (depths.size !== ground.size) return `${ground.size - depths.size} cells no path from the Heart reaches`;
  if (depths.get(formation.shellHeart)! < 2) return "the shell's heart is beside the Heart";
  const misplaced = Object.keys(formation.deposits ?? {}).find((key) => !ground.has(key) || key === formation.shellHeart || depths.get(key)! < 2);
  if (misplaced !== undefined) return `a fixed deposit at ${misplaced} is off the ground, on a heart or beside the Heart`;
  const listed = (formation.demons ?? []).map((d) => d.cell);
  const demon = listed.find((key, i) => !ground.has(key) || key === formation.shellHeart || depths.get(key)! < 2 || listed.indexOf(key) !== i);
  if (demon !== undefined) return `a demon site at ${demon} is off the ground, on the shell’s heart, beside the Heart or listed twice`;
  const classed = Object.keys(formation.classes ?? {}).find((key) => !ground.has(key) || key === formation.shellHeart || depths.get(key)! < 2);
  if (classed !== undefined) return `a class at ${classed} is off the ground, on the shell’s heart or beside the Heart`;
  const flower = formation.pollen?.find((key) => !ground.has(key) || key === formation.shellHeart || depths.get(key)! < 2);
  if (flower !== undefined) return `a pollen cell at ${flower} is off the ground, on the shell’s heart or beside the Heart`;
  if (cellPxAtFit(formation) < GLANCE.cellPx) return `cells are ${cellPxAtFit(formation).toFixed(1)} px at fit, under ${GLANCE.cellPx}`;
  return null;
}
