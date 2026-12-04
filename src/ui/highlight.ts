/**
 * The highlight (spec 13, Paths are drawn on highlight): which active paths
 * the map draws. None by default; a path is drawn while a highlighted cell
 * lies on it, or while its own letter is highlighted.
 */
import { keyOf, pathCells, type ActivePath, type CellKey, type Hex, type Hive, type PathName, type Planet, type Route } from '../engine/engine';

/**
 * The active paths `cell` lies on: as an end (one of a link's cells, the
 * Heart included as Kether) or as a link, a cell of the chain between them.
 */
export function pathsThrough(hive: Hive, paths: readonly ActivePath[], cell: Hex): PathName[] {
  const k = keyOf(cell);
  return paths.filter((p) => pathCells(hive, p).has(k)).map((p) => p.path);
}

/** What is highlighted: cells (hovered or inspected) and paths (a letter hovered or inspected). */
export interface Highlight {
  readonly cells: readonly (Hex | null)[];
  readonly paths: readonly (PathName | null)[];
}

/** The paths highlighted: every active path through a highlighted cell, and each highlighted path itself while it is active. */
export function highlightedPaths(hive: Hive, paths: readonly ActivePath[], { cells, paths: named }: Highlight): Set<PathName> {
  const out = new Set<PathName>();
  for (const c of cells) if (c) for (const p of pathsThrough(hive, paths, c)) out.add(p);
  for (const p of named) if (p && paths.some((a) => a.path === p)) out.add(p);
  return out;
}

/**
 * An upgrade hovered, highlighting what it acts on (spec 18, #205): a
 * planet's Dignity, on its glyphs. An element (#199) joins as its own kind,
 * matching the glyphs of its affinity.
 */
export type Upgrade = { readonly kind: 'dignity'; readonly planet: Planet };

/** What an upgrade acts on: its glyphs, the routes through them (by source), and the cells those routes carry qi along. */
export interface ActsOn {
  readonly glyphs: ReadonlySet<CellKey>;
  readonly routes: ReadonlySet<CellKey>;
  readonly carries: ReadonlySet<CellKey>;
}

/** Whether the content of a cell is one of the glyphs `upgrade` acts on. */
const actedOn = (upgrade: Upgrade, content: Hive['contents'][CellKey] | undefined): boolean => content?.kind === 'glyph' && content.planet === upgrade.planet;

/** The glyphs `upgrade` acts on, and every unbroken route through one of them: Dignity multiplies each such route once. */
export function actsOn(hive: Hive, routes: readonly Route[], upgrade: Upgrade): ActsOn {
  const glyphs = new Set(Object.keys(hive.contents).filter((k) => actedOn(upgrade, hive.contents[k])));
  const through = routes.filter((r) => r.cells?.some((c) => glyphs.has(keyOf(c))));
  return {
    glyphs,
    routes: new Set(through.map((r) => keyOf(r.source))),
    carries: new Set(through.flatMap((r) => (r.cells ?? []).map(keyOf))),
  };
}
