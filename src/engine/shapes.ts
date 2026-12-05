/**
 * The decans' shapes (07-citrinitas.md, Decans): where a planet's glyphs form
 * a line of three, a triangle of three mutually adjacent cells, or a ring of
 * six around one cell. A decan lights wherever its shape is formed, in an arc
 * that reveals the decans, and is never bought (ADR 0015). A layout condition
 * only, never a level (ADR 0004). Pure.
 */
import { along, DIRECTIONS, keyOf, neighbours, type CellKey, type Hex, type Hive, type Planet } from './hive';
import { DECANS, decanInfo, shapeShare, type Shape } from './decans';
import { arcOf, arcRules, type ArcFacts } from './arc';
import type { BuiltArc } from './catalogue';
import type { Decan } from './state';

/** Each shape's instances through one glyph `at`: the cells of each, `at` among them, found from the glyph set `has`. */
const INSTANCES: Record<Shape, (at: Hex, has: (c: Hex) => boolean) => Hex[][]> = {
  // Three in a straight line, `at` first: E, NE and NW cover every axis once.
  line: (at, has) =>
    DIRECTIONS.slice(0, 3)
      .map((d) => [at, along(at, d), along(at, d, 2)])
      .filter((cells) => cells.every(has)),
  // Two neighbours of `at` in consecutive directions are adjacent to each other.
  triangle: (at, has) =>
    DIRECTIONS.map((d, i) => [at, along(at, d), along(at, DIRECTIONS[(i + 1) % 6]!)]).filter((cells) => cells.every(has)),
  // The six around any cell beside `at`.
  ring: (at, has) =>
    neighbours(at)
      .map(neighbours)
      .filter((ring) => ring.every(has)),
};

/**
 * Every instance of `shape` that `planet`'s glyphs form, each once, as its
 * cells: from the glyph it is first found at, in the hive's contents order.
 * Empty when its glyphs form none.
 */
export function shapeInstances(hive: Hive, planet: Planet, shape: Shape): readonly (readonly Hex[])[] {
  const glyphs = new Set(
    Object.entries(hive.contents)
      .filter(([, c]) => c.kind === 'glyph' && c.planet === planet)
      .map(([k]) => k),
  );
  const has = (c: Hex) => glyphs.has(keyOf(c));
  const found = new Map<string, Hex[]>();
  for (const k of glyphs) {
    const [q, r] = k.split(',').map(Number) as [number, number];
    for (const instance of INSTANCES[shape]({ q, r }, has)) {
      const key = instance.map(keyOf).sort().join(' ');
      if (!found.has(key)) found.set(key, instance);
    }
  }
  return [...found.values()];
}

/** The cells of `planet`'s glyphs that are part of a `shape`, empty when its glyphs form none. */
export const shapeCells = (hive: Hive, planet: Planet, shape: Shape): ReadonlySet<CellKey> =>
  new Set(shapeInstances(hive, planet, shape).flatMap((cells) => cells.map(keyOf)));

/** Whether `decan`'s ruler's glyphs form its shape anywhere on the hive. */
export const shapeMet = (hive: Hive, decan: Decan): boolean => {
  const { ruler, shape } = decanInfo(decan);
  return shapeInstances(hive, ruler, shape).length > 0;
};

/** A lit decan: one whose shape stands on the hive, with the cells of each instance of it. */
export interface LitDecan {
  readonly decan: Decan;
  readonly shapes: readonly (readonly Hex[])[];
}

/** The decans lit on `hive` in `arc`, in zodiac order: none in an arc that does not reveal them. */
function litIn(hive: Hive, arc: BuiltArc): readonly LitDecan[] {
  if (!arcRules(arc).revealsDecans) return [];
  return DECANS.map((d) => ({ decan: d.decan, shapes: shapeInstances(hive, d.ruler, d.shape) })).filter((d) => d.shapes.length > 0);
}

/**
 * The decans lit in `state` (ADR 0015), in zodiac order: each whose ruler's
 * glyphs form its shape, from Citrinitas (`ArcRules.revealsDecans`). The map
 * draws them, the Inspector of a cell names those it is part of.
 */
export const litDecans = (state: ArcFacts & { readonly hive: Hive }): readonly LitDecan[] => litIn(state.hive, arcOf(state));

/** The decans lit in `state` whose shape `cell` is part of, in zodiac order. */
export const decansAt = (state: ArcFacts & { readonly hive: Hive }, cell: Hex): readonly Decan[] =>
  litDecans(state)
    .filter((d) => d.shapes.some((cells) => cells.some((c) => keyOf(c) === keyOf(cell))))
    .map((d) => d.decan);

/**
 * The decans' factor for a planet on one route walk: 1 + the share of each
 * lit decan of that planet whose shape the route passes through, ×1 with
 * none. Decans of one planet sum into this one factor, which the router
 * applies once per walk (ADR 0004). Shapes are found once per hive and arc.
 */
export function decanFactors(hive: Hive, arc: BuiltArc): (planet: Planet, route: readonly Hex[]) => number {
  const lit = litIn(hive, arc).map((d) => {
    const { ruler, shape } = decanInfo(d.decan);
    return { ruler, share: shapeShare(shape), cells: new Set(d.shapes.flatMap((cells) => cells.map(keyOf))) };
  });
  if (lit.length === 0) return () => 1;
  return (planet, route) => {
    const keys = route.map(keyOf);
    return lit.reduce((f, d) => (d.ruler === planet && keys.some((k) => d.cells.has(k)) ? f + d.share : f), 1);
  };
}
