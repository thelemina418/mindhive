/**
 * Which cells a route or a path's chain can step between on a hive: the six
 * neighbours of each cell, and the straight-line links some glyphs make across
 * empty cells, each one step long, the cells crossed counting as no distance.
 * Thoth jumps exactly one empty cell; Helios shines across any number of them.
 * The router and paths both step by it, so routing and path reach agree.
 */
import { DIRECTIONS, keyOf, type Hex, type Hive, type Steps } from './hive';
import { CATALOGUE } from './catalogue';
import { isFree } from './placement';

/** Whether `c` holds a glyph whose variety has `link`. */
const links = (hive: Hive, c: Hex, link: 'jumps' | 'shines'): boolean => {
  const content = hive.contents[keyOf(c)];
  return content?.kind === 'glyph' && !!CATALOGUE[content.variety][link];
};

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
 * (Helios) across any number. Every link runs both ways.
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
    return [...near, ...far];
  };
}
