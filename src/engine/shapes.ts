/**
 * The decans' shapes (07-citrinitas.md, Decans): where a planet's glyphs form
 * a line of three, a triangle of three mutually adjacent cells, or a ring of
 * six around one cell. A layout condition only, never a level (ADR 0004).
 * Pure.
 */
import { DIRECTIONS, keyOf, neighbours, type CellKey, type Hex, type Hive, type Planet } from './hive';
import { DECANS, decanEffect, decanInfo, type Shape } from './decans';
import type { Decan, DecanLevels } from './state';

const plus = (a: Hex, b: Hex, times = 1): Hex => ({ q: a.q + b.q * times, r: a.r + b.r * times });

/** Each shape's instances through one glyph `at`: the cells of each, `at` among them, found from the glyph set `has`. */
const INSTANCES: Record<Shape, (at: Hex, has: (c: Hex) => boolean) => Hex[][]> = {
  // Three in a straight line, `at` first: E, NE and NW cover every axis once.
  line: (at, has) =>
    DIRECTIONS.slice(0, 3)
      .map((d) => [at, plus(at, d), plus(at, d, 2)])
      .filter((cells) => cells.every(has)),
  // Two neighbours of `at` in consecutive directions are adjacent to each other.
  triangle: (at, has) =>
    DIRECTIONS.map((d, i) => [at, plus(at, d), plus(at, DIRECTIONS[(i + 1) % 6]!)]).filter((cells) => cells.every(has)),
  // The six around any cell beside `at`.
  ring: (at, has) =>
    neighbours(at)
      .map(neighbours)
      .filter((ring) => ring.every(has)),
};

/** The cells of `planet`'s glyphs that are part of a `shape`, empty when its glyphs form none. */
export function shapeCells(hive: Hive, planet: Planet, shape: Shape): ReadonlySet<CellKey> {
  const glyphs = new Set(
    Object.entries(hive.contents)
      .filter(([, c]) => c.kind === 'glyph' && c.planet === planet)
      .map(([k]) => k),
  );
  const has = (c: Hex) => glyphs.has(keyOf(c));
  const cells = new Set<CellKey>();
  for (const k of glyphs) {
    const [q, r] = k.split(',').map(Number) as [number, number];
    for (const instance of INSTANCES[shape]({ q, r }, has)) for (const c of instance) cells.add(keyOf(c));
  }
  return cells;
}

/** Whether `decan`'s ruler's glyphs form its shape anywhere on the hive. */
export const shapeMet = (hive: Hive, decan: Decan): boolean => {
  const { ruler, shape } = decanInfo(decan);
  return shapeCells(hive, ruler, shape).size > 0;
};

/**
 * The decans' factor for a planet on one route walk: 1 + the sum of the
 * effects of its decans whose shape the route passes through, ×1 with none.
 * Decans of one planet sum into this one factor, which the router applies
 * once per walk (ADR 0004). Shapes are found once per hive and levels.
 */
export function decanFactors(hive: Hive, decans: DecanLevels): (planet: Planet, route: readonly Hex[]) => number {
  const bought = DECANS.filter((d) => decanEffect(decans, d.decan) > 0).map((d) => ({
    ruler: d.ruler,
    effect: decanEffect(decans, d.decan),
    cells: shapeCells(hive, d.ruler, d.shape),
  }));
  if (bought.length === 0) return () => 1;
  return (planet, route) => {
    const keys = route.map(keyOf);
    return bought.reduce((f, d) => (d.ruler === planet && keys.some((k) => d.cells.has(k)) ? f + d.effect : f), 1);
  };
}
