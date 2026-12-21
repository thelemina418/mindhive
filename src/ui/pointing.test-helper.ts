/** Test helper: a hive every row of the tending panel acts on some cell of (#369). */
import { front, type GameState } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { crafted } from '../engine/ground.test-helper';
import type { Row } from './pointing';

/**
 * Lilith's ground (she sends husks) with 2,0 and 2,-1 taken, 60 bees, two of
 * them builders and one a champion, set by hand; then, by real actions: a
 * nursery standing on 1,0, a nursery's site on her 9,0, an armoury on 0,1.
 * One measure of propolis is left free. `lined` draws a beeline of the second
 * cell of her front.
 */
export function busy(lined = false): GameState {
  const ground = crafted({ '2,0': { side: 'hive' }, '2,-1': { side: 'hive' } }, 60, 'lilith');
  const kept: GameState = { ...ground, openingSeen: true, strength: { ...ground.strength, propolis: 3 }, hive: { ...ground.hive, builders: 2 } };
  const built = acted(kept, { type: 'place', kind: 'nursery', cell: '1,0', at: 0 }, { type: 'place', kind: 'nursery', cell: '9,0', at: 0 }, { type: 'place', kind: 'armoury', cell: '0,1', at: 0 });
  const championed: GameState = { ...built, hive: { ...built.hive, champions: 1 } };
  return lined ? acted(championed, { type: 'setBeeline', beeline: [front(championed)[1]!], at: 0 }) : championed;
}

/** The rows the ticket names, and the two more that act on cells. */
export const ROWS: readonly Row[] = ['soldiers', 'workers', 'nurses', 'builders', 'champions', 'aim', 'keep', 'kind:nursery', 'kind:armoury', 'level:1,0'];
