/**
 * Paths on the Tree of Life (02-hive.md, Routing and rates, step 5): which are
 * active in a layout, and how strongly. Pure; the router calls it once per hive.
 */
import { arcReached } from './arc';
import { HEART, HIVE_RADIUS, hexOf, keyOf, reachable, ring, type CellKey, type Hex, type Hive, type Steps } from './hive';
import { isAnchor, PATHS, TUNING, type Anchor, type BuiltArc, type PathEnd, type PathName } from './catalogue';
import { stepsOn } from './reach';

export interface ActivePath {
  readonly path: PathName;
  /** 1 + 0.5·ln(links); the path's effects scale by it. */
  readonly strength: number;
  /**
   * Each distinct pair of cells standing for its two ends in the component it
   * is strongest in, for the renderer: two glyphs, or the Heart and a glyph.
   */
  readonly links: readonly (readonly [Hex, Hex])[];
}

/**
 * The connected components of occupied cells, each a list of cell keys. Any
 * occupied cell, glyph or sigil, joins a component; the Heart joins none. A
 * jump across one empty cell (Thoth) connects like adjacency.
 */
export function components(hive: Hive): CellKey[][] {
  const heart = keyOf(HEART);
  const joins = (c: Hex) => keyOf(c) !== heart && !!hive.contents[keyOf(c)];
  const seen = new Set<CellKey>();
  const out: CellKey[][] = [];
  const steps = stepsOn(hive);
  for (const start of Object.keys(hive.contents)) {
    if (seen.has(start)) continue;
    const group = reachable(hexOf(start), joins, steps).map(keyOf);
    for (const k of group) seen.add(k);
    out.push(group);
  }
  return out;
}

/** The ring Malkuth is anchored on (spec 08): the hive's lifetime edge. */
export const MALKUTH_RING = HIVE_RADIUS;

/** The cell Chokmah is anchored on: the hive's Supernals cell, or null when it has none. */
export const chokmahCell = (hive: Hive): CellKey | null => hive.sanctums.Supernals ?? null;

/**
 * The anchor rule (spec 08, The nine paths): the cells of `group`, a
 * component, that stand for `anchor`. Kether is the Heart, standing for it
 * when some cell of the group steps on to the Heart (it borders the Heart, or
 * links to it as routes do). Chokmah is a glyph on the Supernals cell.
 * Malkuth is each glyph on ring 5 other than the Supernals cell.
 */
export function anchorCells(hive: Hive, group: readonly CellKey[], anchor: Anchor): Hex[] {
  const glyph = (k: CellKey) => hive.contents[k]?.kind === 'glyph';
  switch (anchor) {
    case 'Kether': {
      const heart = keyOf(HEART);
      const steps = stepsOn(hive);
      return group.some((k) => steps(hexOf(k)).some((n) => keyOf(n) === heart)) ? [HEART] : [];
    }
    case 'Chokmah':
      return group.filter((k) => k === chokmahCell(hive) && glyph(k)).map(hexOf);
    case 'Malkuth':
      return group.filter((k) => k !== chokmahCell(hive) && glyph(k) && ring(hexOf(k)) === MALKUTH_RING).map(hexOf);
  }
}

/** The cells of `group` that stand for `end`: an anchor's (`anchorCells`), or each glyph of a planet. */
function endCells(hive: Hive, group: readonly CellKey[], end: PathEnd): Hex[] {
  if (isAnchor(end)) return anchorCells(hive, group, end);
  return group
    .filter((k) => {
      const c = hive.contents[k];
      return c?.kind === 'glyph' && c.planet === end;
    })
    .map(hexOf);
}

/**
 * Whether anything on the hive stands for `end`, in any chain: a glyph of its
 * planet, or a cell its anchor rule counts. What an unlit path's readout asks
 * for is the end that is not.
 */
export function endPlaced(hive: Hive, end: PathEnd): boolean {
  const occupied = Object.keys(hive.contents).filter((k) => k !== keyOf(HEART));
  return endCells(hive, occupied, end).length > 0;
}

/**
 * The links between two ends in the component where they are most: each
 * distinct pair of cells, one standing for each end, never a cell with
 * itself, and a pair whose cells each stand for both ends only once. Empty when no component holds both. `groups` are the hive's
 * components, passed when already found.
 */
export function linksBetween(hive: Hive, [a, b]: readonly [PathEnd, PathEnd], groups: readonly CellKey[][] = components(hive)): (readonly [Hex, Hex])[] {
  let best: (readonly [Hex, Hex])[] = [];
  for (const group of groups) {
    const bs = endCells(hive, group, b);
    const links: (readonly [Hex, Hex])[] = [];
    const seen = new Set<string>();
    for (const x of endCells(hive, group, a)) {
      for (const y of bs) {
        if (keyOf(x) === keyOf(y)) continue;
        // A pair of cells each standing for both ends (two ☽ glyphs on ring 5) counts once.
        const pair = [keyOf(x), keyOf(y)].sort().join('|');
        if (seen.has(pair)) continue;
        seen.add(pair);
        links.push([x, y]);
      }
    }
    if (links.length > best.length) best = links;
  }
  return best;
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
 * The cells an active path lies on (spec 13): its ends, each cell of a link,
 * and the cells between them, those on a shortest chain from one end of a
 * link to the other.
 */
export function pathCells(hive: Hive, path: ActivePath): ReadonlySet<CellKey> {
  let byPath = cellsOf.get(hive);
  if (!byPath) cellsOf.set(hive, (byPath = new WeakMap()));
  const known = byPath.get(path);
  if (known) return known;
  const steps = stepsOn(hive);
  const groups = components(hive);
  const out = new Set<CellKey>();
  for (const [a, b] of path.links) {
    const [ka, kb] = [keyOf(a), keyOf(b)];
    out.add(ka).add(kb);
    const group = new Set(groups.find((g) => g.includes(ka) || g.includes(kb)) ?? []);
    const canPass = (k: CellKey) => group.has(k) || k === ka || k === kb;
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

/** Every path active in `arc`, in PATHS order, at the strength of its strongest component. */
export function activePaths(hive: Hive, arc: BuiltArc): ActivePath[] {
  const groups = components(hive);
  const out: ActivePath[] = [];
  for (const [path, info] of Object.entries(PATHS) as [PathName, (typeof PATHS)[PathName]][]) {
    if (!opensIn(info.from, arc)) continue;
    const links = linksBetween(hive, info.ends, groups);
    if (links.length > 0) out.push({ path, strength: 1 + TUNING.pathLinks * Math.log(links.length), links });
  }
  return out;
}
