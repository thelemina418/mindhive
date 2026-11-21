/**
 * The router: the hive's analytic rates, computed from the layout alone
 * (02-hive.md, Routing and rates). Pure, and cached per hive, so it is
 * recomputed only when the layout changes, never per tick.
 */
import { add, mul, sub, ZERO, type Num } from './num';
import { HEART, hexOf, keyOf, neighbours, ring, type CellKey, type Hex, type Hive } from './hive';
import { CATALOGUE, TUNING, type Element, type PathName, type Qi } from './catalogue';
import { activePaths, type ActivePath } from './paths';

/** One source's route: the cells from the source to the Heart, both included, or null when stranded. */
export interface Route {
  readonly source: Hex;
  readonly cells: readonly Hex[] | null;
  /**
   * The tint of the qi leaving each cell of `cells` (after that cell's glyph
   * has applied its principle), null while raw; the Heart's entry is the tint
   * the qi arrives with. Null when stranded.
   */
  readonly tints: readonly (Element | null)[] | null;
}

export interface HiveRates {
  /** Honey per second made at the Heart. */
  readonly honey: Num;
  /** Qi per second fixed into Tide. */
  readonly tide: Num;
  /** Qi per second diverted into each targeted qliphah, keyed by cell. */
  readonly diversion: Readonly<Record<CellKey, Num>>;
  /** Every source's route, for the renderer. */
  readonly routes: readonly Route[];
  /** The active paths with their strengths, in PATHS order. */
  readonly paths: readonly ActivePath[];
  /** The qi passing through each occupied cell that any qi reaches, keyed by cell. */
  readonly byCell: Readonly<Record<CellKey, CellFlow>>;
  /** The honey/s each source's qi makes at the Heart, keyed by the source's cell. */
  readonly bySource: Readonly<Record<CellKey, Num>>;
}

/** The qi passing through one cell, for the Inspector. */
export interface CellFlow {
  /** qi/s entering the cell, before its glyph acts; a source's own emission included. */
  readonly through: Num;
  /** The sources whose qi passes through the cell, in route order, each once. */
  readonly sources: readonly Hex[];
  /** The glyph's own contribution: the Tide/s it fixes (Luna in flow), else 0. */
  readonly fixed: Num;
}

/**
 * The shortest chain of occupied cells from `source` to the Heart, by BFS that
 * expands neighbours in the order E, NE, NW, W, SW, SE, so the first route
 * found among equals is always the same one. Null when there is none. The
 * `avoid` cell, if given, is treated as empty.
 */
function route(hive: Hive, source: Hex, avoid?: Hex): Hex[] | null {
  const heart = keyOf(HEART);
  const parent = new Map<CellKey, CellKey | null>([[keyOf(source), null]]);
  if (avoid) parent.set(keyOf(avoid), null);
  const queue: CellKey[] = [keyOf(source)];
  for (let i = 0; i < queue.length; i++) {
    const here = queue[i]!;
    for (const n of neighbours(hexOf(here))) {
      const k = keyOf(n);
      if (parent.has(k)) continue;
      if (k === heart) {
        const cells = [HEART];
        for (let at: CellKey | null = here; at !== null; at = parent.get(at)!) cells.unshift(hexOf(at));
        return cells;
      }
      if (!hive.contents[k]) continue;
      parent.set(k, here);
      queue.push(k);
    }
  }
  return null;
}

/**
 * An adjacent Aphrodite draws a source's qi into her own route, even when the
 * source has a shorter one: the source's cell, then her route to the Heart.
 * Her route here is her shortest one that does not run back through the
 * source, so the source's glyph applies once; without one she cannot pull it.
 * The first Aphrodite able to pull, in E, NE, NW, W, SW, SE order, wins.
 */
function pulledRoute(hive: Hive, source: Hex): Hex[] | null {
  for (const n of neighbours(source)) {
    const content = hive.contents[keyOf(n)];
    if (content?.kind !== 'glyph' || content.variety !== 'Aphrodite') continue;
    const hers = route(hive, n, source);
    if (hers) return [source, ...hers];
  }
  return null;
}

/**
 * Walks a route from source to Heart, each glyph applying its principle once.
 * `passing` is told, for each occupied cell, the qi/s entering it and the
 * Tide/s its glyph fixes.
 */
function flowAlong(
  hive: Hive,
  cells: readonly Hex[],
  emitted: Num,
  fixing: boolean,
  passing: (cell: CellKey, entering: Num, fixed: Num) => void,
) {
  let qi: Qi = { rate: emitted, tint: null, fixed: ZERO };
  const tints: (Element | null)[] = [];
  for (const c of cells) {
    const content = hive.contents[keyOf(c)];
    const entering = qi.rate;
    const before = qi.fixed;
    if (content?.kind === 'glyph') qi = CATALOGUE[content.variety].step(qi, fixing);
    if (content) passing(keyOf(c), entering, sub(qi.fixed, before));
    tints.push(qi.tint);
  }
  return { qi, tints };
}

/** Arriving qi becomes honey at ×(1 + its element's zodiac multiplier); raw qi at ×1. */
const honeyOf = (qi: Qi): Num => mul(qi.rate, 1 + (qi.tint ? TUNING.zodiac[qi.tint] : 0));

function compute(hive: Hive, fixing: boolean): HiveRates {
  const paths = activePaths(hive);
  /** A path's strength, 0 while inactive, so `base × strengthOf` is its effect. */
  const strengthOf = (name: PathName) => paths.find((p) => p.path === name)?.strength ?? 0;
  // Ayin: Sol emission +50% × strength, hive-wide.
  const solBoost = 1 + TUNING.paths.Ayin * strengthOf('Ayin');
  let honey = ZERO;
  let tide = ZERO;
  const byCell: Record<CellKey, { through: Num; sources: Hex[]; fixed: Num }> = {};
  const bySource: Record<CellKey, Num> = {};
  /** Runs `source`'s `emitted` qi/s along `cells` to the Heart, banking its honey and Tide. */
  const arrive = (source: Hex, cells: readonly Hex[], emitted: Num) => {
    const passing = (k: CellKey, entering: Num, fixed: Num) => {
      const at = (byCell[k] ??= { through: ZERO, sources: [], fixed: ZERO });
      at.through = add(at.through, entering);
      at.fixed = add(at.fixed, fixed);
      if (!at.sources.some((s) => keyOf(s) === keyOf(source))) at.sources.push(source);
    };
    const { qi, tints } = flowAlong(hive, cells, emitted, fixing, passing);
    const made = honeyOf(qi);
    bySource[keyOf(source)] = add(bySource[keyOf(source)] ?? ZERO, made);
    honey = add(honey, made);
    tide = add(tide, qi.fixed);
    return tints;
  };
  const routes: Route[] = [];
  const stranded: { source: Hex; emitted: Num }[] = [];
  for (const [k, content] of Object.entries(hive.contents)) {
    if (content.kind !== 'glyph') continue;
    const base = CATALOGUE[content.variety].emits;
    if (base === undefined) continue;
    const emitted = content.variety === 'Sol' ? mul(base, solBoost) : base;
    const source = hexOf(k);
    const cells = pulledRoute(hive, source) ?? route(hive, source);
    bySource[k] = ZERO;
    // A stranded source makes nothing (ADR-0001), unless Nun decays its qi into a route.
    if (!cells) {
      routes.push({ source, cells, tints: null });
      stranded.push({ source, emitted });
      continue;
    }
    routes.push({ source, cells, tints: arrive(source, cells, emitted) });
  }
  // Nun: a share of each stranded source's raw emission enters the nearest
  // route cell and flows on to the Heart from there, through every glyph it meets.
  const decay = TUNING.paths.Nun * strengthOf('Nun');
  if (decay > 0) {
    for (const { source, emitted } of stranded) {
      const into = nearestRouteTail(routes, source);
      if (into) arrive(source, into, mul(emitted, decay));
    }
  }
  return { honey, tide, diversion: {}, routes, paths, byCell, bySource };
}

/** Hex distance between two cells. */
const distance = (a: Hex, b: Hex): number => ring({ q: a.q - b.q, r: a.r - b.r });

/**
 * The rest of the route from the route cell nearest `from` (the Heart
 * included), or null when no source has a route. Ties go to the cell met first
 * walking the routes in order, each from source to Heart.
 */
function nearestRouteTail(routes: readonly Route[], from: Hex): readonly Hex[] | null {
  let best: { cells: readonly Hex[]; at: number; d: number } | null = null;
  for (const { cells } of routes) {
    cells?.forEach((c, at) => {
      const d = distance(c, from);
      if (!best || d < best.d) best = { cells, at, d };
    });
  }
  const found = best as { cells: readonly Hex[]; at: number } | null;
  return found && found.cells.slice(found.at);
}

/** Whether the hive is producing in flow or in a breather; Salt fixes Tide only in flow. */
export type Producing = 'flow' | 'breather';

const cache = new WeakMap<Hive, Partial<Record<Producing, HiveRates>>>();

/**
 * The hive's rates per second at speed ×1, in flow (the default) or in a
 * breather, where nothing is fixed into Tide. The hive is immutable, so the
 * result is cached per hive.
 */
export function hiveRates(state: { readonly hive: Hive }, mode: Producing = 'flow'): HiveRates {
  let byMode = cache.get(state.hive);
  if (!byMode) cache.set(state.hive, (byMode = {}));
  return (byMode[mode] ??= compute(state.hive, mode === 'flow'));
}
