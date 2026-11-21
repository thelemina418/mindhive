/**
 * Paths on the Tree of Life (02-hive.md, Routing and rates, step 5): which are
 * active in a layout, and how strongly. Pure; the router calls it once per hive.
 */
import { HEART, hexOf, keyOf, neighbours, type CellKey, type Hex, type Hive } from './hive';
import { PATHS, TUNING, type PathName } from './catalogue';

export interface ActivePath {
  readonly path: PathName;
  /** 1 + 0.5·ln(links); the path's effects scale by it. */
  readonly strength: number;
  /** Each distinct (A glyph, B glyph) pair in the component it is strongest in, for the renderer. */
  readonly links: readonly (readonly [Hex, Hex])[];
}

/**
 * The connected components of occupied cells, each a list of cell keys. Any
 * occupied cell, glyph or sigil, joins a component; the Heart joins none.
 */
export function components(hive: Hive): CellKey[][] {
  const heart = keyOf(HEART);
  const seen = new Set<CellKey>();
  const out: CellKey[][] = [];
  for (const start of Object.keys(hive.contents)) {
    if (seen.has(start)) continue;
    seen.add(start);
    const group = [start];
    for (let i = 0; i < group.length; i++) {
      for (const n of neighbours(hexOf(group[i]!))) {
        const k = keyOf(n);
        if (k === heart || seen.has(k) || !hive.contents[k]) continue;
        seen.add(k);
        group.push(k);
      }
    }
    out.push(group);
  }
  return out;
}

/** Every active path, in PATHS order, at the strength of its strongest component. */
export function activePaths(hive: Hive): ActivePath[] {
  const groups = components(hive);
  const out: ActivePath[] = [];
  for (const [path, info] of Object.entries(PATHS) as [PathName, (typeof PATHS)[PathName]][]) {
    const [a, b] = info.planets;
    let best: (readonly [Hex, Hex])[] = [];
    for (const group of groups) {
      const of = (planet: string) =>
        group.filter((k) => {
          const c = hive.contents[k];
          return c?.kind === 'glyph' && c.planet === planet;
        });
      const links = of(a).flatMap((x) => of(b).map((y) => [hexOf(x), hexOf(y)] as const));
      if (links.length > best.length) best = links;
    }
    if (best.length > 0) out.push({ path, strength: 1 + TUNING.pathLinks * Math.log(best.length), links: best });
  }
  return out;
}
