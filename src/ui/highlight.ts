/**
 * The highlight (spec 13, Paths are drawn on highlight): which active paths
 * the map draws. None by default; a path is drawn while a highlighted cell
 * lies on it, or while its own letter is highlighted.
 */
import { keyOf, pathCells, type ActivePath, type Hex, type Hive, type PathName } from '../engine/engine';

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
