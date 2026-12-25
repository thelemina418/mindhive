/**
 * The plain player's buying (spec 09, The plain player; spec 05, Pace
 * targets): in each tending, after the rest of it (`tend`), it raises the
 * cheapest building level the honey covers, again and again until it covers
 * none; a tie goes to the armoury, the shrine, the chandlery, then to the panel's order (`purchases`).
 * It plays nothing forward and compares no layouts: a rule a person follows
 * without searching (ADR 0005, ADR 0019). Every level goes through `apply`.
 */
import type { BuildingKind, GameState } from '../engine/engine';
import { act, affordable } from './cycle';

/** What the plain player raised in a tending, in order. */
export interface Buying {
  readonly state: GameState;
  readonly bought: readonly BuildingKind[];
}

/** The plain player's buying in a tending: `state` with no building level left that the honey covers. */
export function buyLevels(state: GameState): Buying {
  const bought: BuildingKind[] = [];
  for (;;) {
    const [cheapest] = affordable(state);
    if (!cheapest) return { state, bought };
    state = act(state, cheapest.action);
    bought.push(cheapest.what);
  }
}
