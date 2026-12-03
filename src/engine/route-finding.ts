/**
 * Finding the routes qi takes to the Heart, for the router (02-hive.md,
 * Routing and rates): a source's shortest route, an Aphrodite's pull, and the
 * route tail Nun decays stranded qi into. Pure.
 */
import { HEART, keyOf, neighbours, ring, shortestChain, type Hex, type Hive } from './hive';
import { glyphAt } from './placement';
import { stepsOn } from './reach';
import type { Route } from './routing';

/**
 * The shortest chain of occupied cells from `source` to the Heart, ties going
 * to the earlier direction in E, NE, NW, W, SW, SE order, so the route found
 * among equals is always the same one. Null when there is none. The `avoid`
 * cell, if given, is treated as empty. A jump across one empty cell (Thoth) is
 * one step, and the cell jumped is not on the route.
 */
export const route = (hive: Hive, source: Hex, avoid?: Hex): Hex[] | null =>
  shortestChain(source, HEART, (c) => !!hive.contents[keyOf(c)] && !(avoid && keyOf(c) === keyOf(avoid)), stepsOn(hive));

/**
 * An adjacent Aphrodite draws a source's qi into her own route, even when the
 * source has a shorter one: the source's cell, then her route to the Heart.
 * Her route here is her shortest one that does not run back through the
 * source, so the source's glyph applies once; without one she cannot pull it.
 * The first Aphrodite able to pull, in E, NE, NW, W, SW, SE order, wins.
 */
export function pulledRoute(hive: Hive, source: Hex): Hex[] | null {
  for (const n of neighbours(source)) {
    if (!glyphAt(hive, n)?.pulls) continue;
    const hers = route(hive, n, source);
    if (hers) return [source, ...hers];
  }
  return null;
}

/** Hex distance between two cells. */
const distance = (a: Hex, b: Hex): number => ring({ q: a.q - b.q, r: a.r - b.r });

/**
 * The rest of the route from the route cell nearest `from` (the Heart
 * included), or null when no source has a route. Ties go to the cell met first
 * walking the routes in order, each from source to Heart.
 */
export function nearestRouteTail(routes: readonly Route[], from: Hex): readonly Hex[] | null {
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
