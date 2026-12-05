/**
 * The highlight (spec 13, Paths are drawn on highlight): which active paths
 * the map draws. None by default; a path is drawn while a highlighted cell
 * lies on it, or while its own letter is highlighted.
 */
import { CATALOGUE, keyOf, levelFor, pathCells, signInfo, type ActivePath, type CellKey, type Hex, type Hive, type LevelledQi, type PathName, type Planet, type Route, type Sign } from '../engine/engine';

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
 * A readout hovered, highlighting what it acts on (spec 18, #205): a
 * planet's Dignity, on its glyphs; an element level (spec 19), on the
 * qi arriving at the Heart with its element; or a sign (#211), by its modality.
 */
export type Readout =
  | { readonly kind: 'dignity'; readonly planet: Planet }
  | { readonly kind: 'element'; readonly element: LevelledQi }
  | { readonly kind: 'sign'; readonly sign: Sign };

/** What a readout acts on: its glyphs, the routes through them (by source), and the cells those routes carry qi along. */
export interface ActsOn {
  readonly glyphs: ReadonlySet<CellKey>;
  readonly routes: ReadonlySet<CellKey>;
  readonly carries: ReadonlySet<CellKey>;
}

/** Whether the content of a cell is one of the glyphs a planet's Dignity acts on. */
const ofPlanet = (planet: Planet, content: Hive['contents'][CellKey] | undefined): boolean => content?.kind === 'glyph' && content.planet === planet;

/**
 * The glyphs `readout` acts on, and the unbroken routes it acts on, with the
 * cells they carry qi along. Dignity: the planet's glyphs and every route
 * through one, which it multiplies once. An element level: every route whose
 * qi arrives at the Heart with its element (raw qi's: untinted), and on them
 * the glyphs tinting it so, or for raw qi their sources. A sign: see `bySign`.
 */
export function actsOn(hive: Hive, routes: readonly Route[], readout: Readout): ActsOn {
  const { glyphs, through } =
    readout.kind === 'dignity' ? byPlanet(hive, routes, readout.planet) : readout.kind === 'element' ? byElement(hive, routes, readout.element) : bySign(hive, routes, readout.sign);
  return {
    glyphs,
    routes: new Set(through.map((r) => keyOf(r.source))),
    carries: new Set(through.flatMap((r) => (r.cells ?? []).map(keyOf))),
  };
}

/** A planet's glyphs, and the routes through one of them. */
function byPlanet(hive: Hive, routes: readonly Route[], planet: Planet) {
  const glyphs = new Set(Object.keys(hive.contents).filter((k) => ofPlanet(planet, hive.contents[k])));
  return { glyphs, through: routes.filter((r) => r.cells?.some((c) => glyphs.has(keyOf(c)))) };
}

/** The routes arriving at the Heart with `element`'s qi, and on them the glyphs tinting it so (raw qi's: their sources). */
function byElement(hive: Hive, routes: readonly Route[], element: LevelledQi) {
  const through = routes.filter((r) => r.tints && r.tints.length > 0 && levelFor(r.tints.at(-1)!) === element);
  const tints = (k: CellKey) => {
    const content = hive.contents[k];
    return content?.kind === 'glyph' && CATALOGUE[content.variety].tint === element;
  };
  const glyphs = new Set(through.flatMap((r) => (element === 'Raw' ? [keyOf(r.source)] : (r.cells ?? []).map(keyOf).filter(tints))));
  return { glyphs, through };
}

/**
 * Where a sign acts (#211), by its modality (#207), on each route the cells
 * it acts at: cardinal, each glyph tinting its element (one already over
 * Spirit adds nothing); fixed, where the route first takes its element's
 * tint, the route carrying it on; mutable, where its element's qi is tinted
 * another (Spirit too). Its routes are those with such a cell.
 */
function bySign(hive: Hive, routes: readonly Route[], sign: Sign) {
  const { element, modality } = signInfo(sign);
  const tinting = (k: CellKey) => {
    const content = hive.contents[k];
    return content?.kind === 'glyph' && CATALOGUE[content.variety].tint === element;
  };
  const at = ({ cells, tints }: Route): CellKey[] => {
    if (!cells || !tints) return [];
    const keys = cells.map(keyOf);
    if (modality === 'cardinal') return keys.filter((k, i) => tints[i] === element && tinting(k));
    if (modality === 'fixed') {
      const first = tints.indexOf(element);
      return first < 0 ? [] : [keys[first]!];
    }
    return keys.filter((_, i) => i > 0 && tints[i - 1] === element && tints[i] !== element && tints[i] !== null);
  };
  const acting = routes.map((r) => [r, at(r)] as const).filter(([, cells]) => cells.length > 0);
  return { glyphs: new Set(acting.flatMap(([, cells]) => cells)), through: acting.map(([r]) => r) };
}
