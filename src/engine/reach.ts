/**
 * Which cells a route or a path's chain can step between on a hive: the six
 * neighbours of each cell, and the jump a glyph like Thoth makes in a straight
 * line across one empty cell, which counts as one step, the gap as no distance.
 * The router and paths both step by it, so routing and path reach agree.
 */
import { DIRECTIONS, keyOf, type Hex, type Hive, type Steps } from './hive';
import { CATALOGUE } from './catalogue';
import { isFree } from './placement';

const jumps = (hive: Hive, c: Hex): boolean => {
  const content = hive.contents[keyOf(c)];
  return content?.kind === 'glyph' && !!CATALOGUE[content.variety].jumps;
};

/**
 * The cells one step from each cell of `hive`: its neighbours in E, NE, NW, W,
 * SW, SE order, then, in the same order, each cell two along a direction whose
 * middle cell is free (open, empty, within the radius) when either end holds a
 * jumping glyph. The link runs both ways.
 */
export function stepsOn(hive: Hive): Steps {
  return (c) => {
    const near = DIRECTIONS.map((d) => ({ q: c.q + d.q, r: c.r + d.r }));
    const here = jumps(hive, c);
    const far = DIRECTIONS.flatMap((d, i) => {
      const beyond = { q: c.q + 2 * d.q, r: c.r + 2 * d.r };
      return isFree(hive, near[i]!) && (here || jumps(hive, beyond)) ? [beyond] : [];
    });
    return [...near, ...far];
  };
}
