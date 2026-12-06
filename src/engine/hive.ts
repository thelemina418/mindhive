/**
 * The hive's bees at work (spec 02, The simulation and Posts): how many bees
 * the brood makes, their castes, where the workers are posted and the honey
 * they make. Pure.
 */
import { D, mul, type Num } from './num';
import { HEART } from './map';
import { TUNING } from './tuning';
import type { GameState } from './state';

/** The hive's bees: the whole bees of the brood, split into castes by the default mix. */
export interface Bees {
  readonly total: number;
  readonly workers: number;
  readonly soldiers: number;
}

/** Bees posted on one cell: workers harvesting there, soldiers there, and (at the Heart only) workers waiting for a post. */
export interface Post {
  readonly workers: number;
  readonly soldiers: number;
  readonly waiting: number;
}

/** The castes of `total` whole bees: soldiers the floor of `total × soldiers`, workers the rest. */
export function castes(total: number): Bees {
  const soldiers = Math.floor(total * TUNING.castes.soldiers);
  return { total, workers: total - soldiers, soldiers };
}

/** The hive's bees now. */
export const bees = (state: GameState): Bees => castes(Math.floor(state.hive.brood));

/** The held cells in the order workers take posts: richest first, ties by cell key. */
export function harvestOrder(state: GameState): readonly { key: string; yield: number }[] {
  const held: { key: string; yield: number }[] = [];
  for (const [key, cell] of Object.entries(state.map.cells)) if (cell.side === 'hive') held.push({ key, yield: cell.yield });
  return held.sort((a, b) => b.yield - a.yield || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
}

/** The brood's growth per second: `hatch` plus `perCell` per held cell. */
export const hatchRate = (heldCells: number): number => TUNING.brood.hatch + TUNING.brood.perCell * heldCells;

/** The honey per second `workers` make posted in `order`: each at most `perCell` to a cell, `honey` × its yield. */
export function harvestRate(order: readonly { yield: number }[], workers: number): number {
  let left = workers;
  let yields = 0;
  for (const cell of order) {
    if (left <= 0) break;
    const n = Math.min(left, TUNING.harvest.perCell);
    yields += n * cell.yield;
    left -= n;
  }
  return yields * TUNING.harvest.honey;
}

/**
 * Each cell's posted bees: workers on held cells, richest first (ties by
 * key), at most `perCell` to a cell, the rest waiting at the Heart. Soldiers
 * take no posts yet. Cells with no one posted are left out.
 */
export function posts(state: GameState): Readonly<Record<string, Post>> {
  const out: Record<string, Post> = {};
  let left = bees(state).workers;
  for (const { key } of harvestOrder(state)) {
    if (left <= 0) break;
    const n = Math.min(left, TUNING.harvest.perCell);
    out[key] = { workers: n, soldiers: 0, waiting: 0 };
    left -= n;
  }
  if (left > 0) out[HEART] = { ...(out[HEART] ?? { workers: 0, soldiers: 0 }), waiting: left };
  return out;
}

/** The honey per second the hive's posted workers make now. */
export const honeyRate = (state: GameState): Num => D(harvestRate(harvestOrder(state), bees(state).workers));

/** The honey per second one cell's posted workers make. */
export function cellHoneyRate(state: GameState, key: string): Num {
  const post = posts(state)[key];
  const cell = state.map.cells[key];
  return post && cell ? mul(post.workers * cell.yield, TUNING.harvest.honey) : D(0);
}
