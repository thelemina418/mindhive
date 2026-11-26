/**
 * The Heart's step: what happens to a walk's qi as it enters the Heart, after
 * the router has walked it there (spec 07). Pure.
 */
import type { Element, Qi } from './catalogue';
import type { Hex, Hive } from './hive';
import { glyphAt } from './placement';

/** A walk's qi as it arrives, and the tint leaving each of its cells, the Heart's entry last. */
export interface Walked {
  readonly qi: Qi;
  readonly tints: readonly (Element | null)[];
}

/**
 * A walk entering the Heart from a glyph that sends Spirit (Shemesh, ☉'s third
 * variety) arrives as Spirit, all of it: the qi it sends into the Heart, its
 * own or a route's it passes on. It is not a meeting, so the cell's own
 * outgoing tint, which its neighbours read, is unchanged. Any other walk
 * arrives as it was walked.
 */
export function intoTheHeart(hive: Hive, cells: readonly Hex[], walked: Walked): Walked {
  const last = cells[cells.length - 2];
  if (!last || !glyphAt(hive, last)?.sendsSpirit || walked.qi.tint === 'Spirit') return walked;
  return { qi: { ...walked.qi, tint: 'Spirit' }, tints: [...walked.tints.slice(0, -1), 'Spirit'] };
}
