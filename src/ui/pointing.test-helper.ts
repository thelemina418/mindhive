/** Test helper: a hive every row of the tending panel acts on some cell of (#369). */
import { front, type GameState } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { armed, crafted, trained } from '../engine/ground.test-helper';
import type { Row } from './pointing';

/**
 * Lilith's ground (it sends surges) with 2,0 and 2,-1 taken, 60 bees, two of
 * them builders, twenty soldiers and two chandlers, set by hand,
 * and a building of each kind there. `lined` draws a beeline of the
 * second cell of the shell's front.
 */
export function busy(lined = false): GameState {
  const ground = crafted({ '2,0': { side: 'hive' }, '2,-1': { side: 'hive' } }, 60, 'lilith');
  const built = armed(trained({ ...ground, openingSeen: true }, { nurses: 0, builders: 2, soldiers: 20, chandlers: 2 }));
  return lined ? acted(built, { type: 'setBeeline', beeline: [front(built)[1]!], at: 0 }) : built;
}

/** The rows the ticket names, and the two more that act on cells. */
export const ROWS: readonly Row[] = ['soldiers', 'workers', 'nurses', 'builders', 'chandlers', 'aim', 'unrest', 'building:heart', 'building:nursery', 'building:lodge', 'building:armoury', 'building:chandlery'];
