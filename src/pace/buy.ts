/**
 * The plain player's buying (spec 04, The tended hive, The plain player;
 * spec 05, Pace targets): in each tending, after its points and build-up
 * order (`tend`), it spends the rest of its honey on strength, one level at a
 * time, the cheapest level each time, until the honey covers none. It plays
 * nothing forward and compares no layouts: a rule a person follows without
 * searching (ADR 0005, ADR 0019).
 */
import type { GameState } from '../engine/engine';
import { act, affordable, type Bought } from './cycle';

/** What the plain player bought in a tending, in order. */
export interface Buying {
  readonly state: GameState;
  readonly bought: readonly Bought[];
}

/**
 * The plain player's buying in a tending: the cheapest strength level the
 * honey covers, again and again until it covers none; a tie goes to the
 * panel's order (foragers, craft, stingers, brood, wax processing). Its
 * allowance points are bought before, whenever the honey covers one
 * (`tend`), so a point is never bought here. Every buy goes through `apply`.
 */
export function buyStrength(state: GameState): Buying {
  const bought: Bought[] = [];
  for (;;) {
    const [cheapest] = affordable(state).filter((p) => p.what !== 'point');
    if (!cheapest) return { state, bought };
    state = act(state, cheapest.action);
    bought.push(cheapest.what);
  }
}
