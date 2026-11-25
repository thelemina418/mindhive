/**
 * Which cells a route or a path's chain can step between on a hive: the six
 * neighbours of each cell, and the straight-line links some glyphs make across
 * empty cells, each one step long, the cells crossed counting as no distance.
 * Thoth jumps exactly one empty cell; Helios shines across any number of them.
 * Kronos closes the two sides along its own ring.
 * The router and paths both step by it, so routing and path reach agree.
 */
import { DIRECTIONS, ring, type Hex, type Hive, type Steps } from './hive';
import { glyphAt, isFree } from './placement';

/** Whether `c` holds a glyph whose variety has `link`. */
const links = (hive: Hive, c: Hex, link: 'jumps' | 'shines' | 'closes'): boolean => !!glyphAt(hive, c)?.[link];

/** Whether a step between `a` and `b` runs along one ring with a closing glyph (Kronos) at either end. */
const closed = (hive: Hive, a: Hex, b: Hex): boolean => ring(a) === ring(b) && (links(hive, a, 'closes') || links(hive, b, 'closes'));

/**
 * Walking from `c` along `d` across free cells (open, empty, within the
 * radius), the first cell that is not free and how many were crossed; null
 * when the cell beside `c` is not free.
 */
function lineEnd(hive: Hive, c: Hex, d: Hex): { end: Hex; crossed: number } | null {
  let crossed = 0;
  let at = { q: c.q + d.q, r: c.r + d.r };
  while (isFree(hive, at)) {
    crossed++;
    at = { q: at.q + d.q, r: at.r + d.r };
  }
  return crossed > 0 ? { end: at, crossed } : null;
}

/**
 * The cells one step from each cell of `hive`: its neighbours in E, NE, NW, W,
 * SW, SE order, then, in the same order, the cell at the end of a straight run
 * of free cells along each direction when either end holds a glyph that links
 * that far: a jumping glyph (Thoth) across exactly one, a shining glyph
 * (Helios) across any number. Every link runs both ways. A step along a ring
 * to or from a closing glyph (Kronos) is refused, in either direction; its
 * inward and outward steps, the Heart included, stay open.
 */
export function stepsOn(hive: Hive): Steps {
  return (c) => {
    const near = DIRECTIONS.map((d) => ({ q: c.q + d.q, r: c.r + d.r }));
    const far = DIRECTIONS.flatMap((d) => {
      const line = lineEnd(hive, c, d);
      if (!line) return [];
      const either = (link: 'jumps' | 'shines') => links(hive, c, link) || links(hive, line.end, link);
      return (line.crossed === 1 && either('jumps')) || either('shines') ? [line.end] : [];
    });
    return [...near, ...far].filter((n) => !closed(hive, c, n));
  };
}
