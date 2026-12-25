/** Test helper: a hive every row of the tending panel acts on some cell of (#369). */
import { front, type GameState } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { crafted, trained } from '../engine/ground.test-helper';
import type { Row } from './pointing';

/**
 * Lilith's ground (she sends raids) with 2,0 and 2,-1 taken, 60 bees, two of
 * them builders, twenty soldiers and two chandlers, set by hand: the nursery
 * stands on 1,0, the armoury on 0,1, the lodge on 1,-1 and the chandlery on
 * 2,-1. `lined` draws a beeline of the
 * second cell of her front.
 */
export function busy(lined = false): GameState {
  const ground = crafted({ '2,0': { side: 'hive' }, '2,-1': { side: 'hive' } }, 60, 'lilith');
  const { buildings, ...rest } = trained({ ...ground, openingSeen: true }, { nurses: 0, builders: 2, soldiers: 20, chandlers: 2 });
  const built: GameState = {
    ...rest,
    buildings: { ...buildings, nursery: { ...buildings.nursery, cell: '1,0' }, lodge: { ...buildings.lodge, cell: '1,-1' }, armoury: { ...buildings.armoury, cell: '0,1' }, chandlery: { ...buildings.chandlery, cell: '2,-1' } },
  };
  return lined ? acted(built, { type: 'setBeeline', beeline: [front(built)[1]!], at: 0 }) : built;
}

/** The rows the ticket names, and the two more that act on cells. */
export const ROWS: readonly Row[] = ['soldiers', 'workers', 'nurses', 'builders', 'chandlers', 'aim', 'alarm', 'building:heart', 'building:nursery', 'building:lodge', 'building:armoury', 'building:chandlery'];
