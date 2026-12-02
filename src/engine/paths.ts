/**
 * Paths on the Tree of Life (02-hive.md, Routing and rates, step 5): which are
 * active in a layout, and how strongly. A path is active where its two ends
 * touch (spec 15). Pure; the router calls it once per hive.
 */
import { arcReached } from './arc';
import { HEART, HIVE_RADIUS, hexOf, keyOf, ring, type CellKey, type Hex, type Hive, type Planet, type Steps } from './hive';
import { isAnchor, PATHS, TUNING, type BuiltArc, type PathEnd, type PathName } from './catalogue';
import { stepsOn } from './reach';

export interface ActivePath {
  readonly path: PathName;
  /** 1 + 0.5·ln(touching pairs); the path's effects scale by it. */
  readonly strength: number;
  /**
   * Each touching pair of cells standing for its two ends, for the renderer:
   * two glyphs, or an anchor's cell and a glyph.
   */
  readonly pairs: readonly (readonly [Hex, Hex])[];
}

/** The ring Malkuth is anchored on (spec 08): the hive's lifetime edge. */
export const MALKUTH_RING = HIVE_RADIUS;

/** The cell Chokmah is anchored on: the hive's Supernals cell, or null when it has none. */
export const chokmahCell = (hive: Hive): CellKey | null => hive.sanctums.Supernals ?? null;

const isConduit = (hive: Hive, k: CellKey): boolean => {
  const c = hive.contents[k];
  return c?.kind === 'sigil' && c.sigil === 'Conduit';
};

const isGlyphOf = (hive: Hive, k: CellKey, planet: Planet): boolean => {
  const c = hive.contents[k];
  return c?.kind === 'glyph' && c.planet === planet;
};

/** Whether `k` is a cell Malkuth stands on: ring 5, other than the Supernals cell. */
const onMalkuth = (hive: Hive, k: CellKey): boolean => k !== chokmahCell(hive) && ring(hexOf(k)) === MALKUTH_RING;

/** A cell's run of Conduits and the cells it touches (`touchFrom`). */
interface Touch {
  readonly run: readonly CellKey[];
  readonly touched: ReadonlySet<CellKey>;
}

/** Each cell's touch, per hive: a hive is never changed in place, so it holds for the hive's life. */
const touchesOf = new WeakMap<Hive, Map<CellKey, Touch>>();

/**
 * What `from` touches (spec 15): its run, the Conduits joined to it by
 * Conduits alone, in the order found; and every cell one step from it or from
 * a Conduit of its run, those Conduits included. A step is one `stepsOn`
 * gives, so a Thoth jump or a Nogah link borders like a neighbour.
 */
function touchFrom(hive: Hive, from: Hex, steps: Steps): Touch {
  const start = keyOf(from);
  let byCell = touchesOf.get(hive);
  if (!byCell) touchesOf.set(hive, (byCell = new Map()));
  const known = byCell.get(start);
  if (known) return known;
  const run: CellKey[] = [];
  const touched = new Set<CellKey>();
  const queue = [from];
  for (let i = 0; i < queue.length; i++) {
    for (const n of steps(queue[i]!)) {
      const k = keyOf(n);
      if (k === start || touched.has(k)) continue;
      touched.add(k);
      if (isConduit(hive, k)) {
        run.push(k);
        queue.push(n);
      }
    }
  }
  const touch = { run, touched };
  byCell.set(start, touch);
  return touch;
}

/**
 * Whether anything on the hive stands for `end`: a glyph of its planet, or,
 * for an anchor, its place: the Heart and ring 5 always, the Supernals cell
 * while the hive has one. What an unlit path's readout asks for is the end
 * that is not.
 */
export function endPlaced(hive: Hive, end: PathEnd): boolean {
  if (end === 'Chokmah') return chokmahCell(hive) !== null;
  if (isAnchor(end)) return true;
  return Object.keys(hive.contents).some((k) => isGlyphOf(hive, k, end));
}

/** The glyphs of `planet` on the hive. */
const glyphsOf = (hive: Hive, planet: Planet): Hex[] => Object.keys(hive.contents).filter((k) => isGlyphOf(hive, k, planet)).map(hexOf);

/**
 * The touching pairs of a path's two ends (spec 15): one
 * cell standing for each end. Two glyphs touch when one borders the other or
 * Conduits alone join them. An anchor is touched by a glyph of the other end
 * on it or beside it, or joined to it by Conduits alone: Kether, the Heart,
 * from beside it; Chokmah, the Supernals cell, on it or beside it; Malkuth on
 * any ring-5 cell but the Supernals cell, the glyph or a Conduit of its run
 * standing there, which is the pair's anchor cell. Kether and Chokmah touch
 * where Conduits alone join the Heart to the Supernals cell. Each pair is in
 * the order of `ends`.
 */
export function touchingPairs(hive: Hive, [a, b]: readonly [PathEnd, PathEnd]): (readonly [Hex, Hex])[] {
  if (!isAnchor(a) && isAnchor(b)) return touchingPairs(hive, [b, a]).map(([x, y]) => [y, x] as const);
  const steps = stepsOn(hive);
  if (a === 'Malkuth') {
    return glyphsOf(hive, b as Planet).flatMap((y) => {
      const k = keyOf(y);
      if (onMalkuth(hive, k)) return [[y, y] as const];
      const m = touchFrom(hive, y, steps).run.find((c) => onMalkuth(hive, c));
      return m ? [[hexOf(m), y] as const] : [];
    });
  }
  const chokmah = chokmahCell(hive);
  const endCells = (end: PathEnd): Hex[] => (end === 'Kether' ? [HEART] : end === 'Chokmah' ? (chokmah ? [hexOf(chokmah)] : []) : end === 'Malkuth' ? [] : glyphsOf(hive, end));
  const ys = endCells(b);
  const pairs: (readonly [Hex, Hex])[] = [];
  for (const x of endCells(a)) {
    const { touched } = touchFrom(hive, x, steps);
    for (const y of ys) if (touched.has(keyOf(y)) || (a === 'Chokmah' && keyOf(y) === keyOf(x))) pairs.push([x, y]);
  }
  return pairs;
}

/** Each cell's step count from `from`, through cells `canPass` allows. */
function distances(from: Hex, canPass: (k: CellKey) => boolean, steps: Steps): Map<CellKey, number> {
  const out = new Map<CellKey, number>([[keyOf(from), 0]]);
  let frontier = [from];
  for (let d = 1; frontier.length > 0; d++) {
    const next: Hex[] = [];
    for (const c of frontier) {
      for (const n of steps(c)) {
        const k = keyOf(n);
        if (out.has(k) || !canPass(k)) continue;
        out.set(k, d);
        next.push(n);
      }
    }
    frontier = next;
  }
  return out;
}

/** Each active path's cells, per hive. */
const cellsOf = new WeakMap<Hive, WeakMap<ActivePath, ReadonlySet<CellKey>>>();

/**
 * The cells an active path lies on (spec 13): each cell of a touching pair
 * and the Conduits between them, those on a shortest run of Conduits from one
 * cell of a pair to the other.
 */
export function pathCells(hive: Hive, path: ActivePath): ReadonlySet<CellKey> {
  let byPath = cellsOf.get(hive);
  if (!byPath) cellsOf.set(hive, (byPath = new WeakMap()));
  const known = byPath.get(path);
  if (known) return known;
  const steps = stepsOn(hive);
  const out = new Set<CellKey>();
  for (const [a, b] of path.pairs) {
    const [ka, kb] = [keyOf(a), keyOf(b)];
    out.add(ka).add(kb);
    const canPass = (k: CellKey) => isConduit(hive, k) || k === ka || k === kb;
    const fromA = distances(a, canPass, steps);
    const fromB = distances(b, canPass, steps);
    const length = fromA.get(kb);
    if (length === undefined) continue;
    for (const [k, d] of fromA) if (d + (fromB.get(k) ?? Infinity) === length) out.add(k);
  }
  byPath.set(path, out);
  return out;
}

/** Whether a path whose first arc is `from` can be active in `arc`. */
const opensIn = (from: BuiltArc | undefined, arc: BuiltArc): boolean => !from || arcReached(arc, from);

/** Every path active in `arc`, in PATHS order, at the strength its touching pairs give. */
export function activePaths(hive: Hive, arc: BuiltArc): ActivePath[] {
  const out: ActivePath[] = [];
  for (const [path, info] of Object.entries(PATHS) as [PathName, (typeof PATHS)[PathName]][]) {
    if (!opensIn(info.from, arc)) continue;
    const pairs = touchingPairs(hive, info.ends);
    if (pairs.length > 0) out.push({ path, strength: 1 + TUNING.pathPairs * Math.log(pairs.length), pairs });
  }
  return out;
}
