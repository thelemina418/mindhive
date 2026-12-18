/**
 * The plain player's buying (spec 05, Pace runner): in each tending, after
 * its points and build-up order (`tend`), it buys up to two purchases, each the one that takes ground
 * soonest when a copy of the game is played forward.
 */
import { advanceTo, fallen, type GameState } from '../engine/engine';
import { act, affordable, LOOK_MS, sessionAndBreather, tend, TENDING_SECONDS, type Bought, type Walk } from './cycle';

/** How far forward a copy is played, in credited hours, before the plain player gives up on it taking ground. */
export const HORIZON_HOURS = 3;
/** At most this many purchases a tending (spec 05, Pace runner). */
export const BUYS_A_TENDING = 2;

/**
 * Plays `state`, in tending at `at`, forward as plain play would (sessions,
 * breathers, tending's points and build-up order, buying no strength) until the hive next takes
 * ground or its shell falls, and returns the wall clock it happened at; Infinity
 * when `horizon` credited hours pass first.
 */
export function groundTakenAt(state: GameState, at: number, horizon = HORIZON_HOURS): number {
  const gained = state.hive.gained;
  const until = state.credited + horizon * 3600;
  const took = (s: GameState) => s.hive.gained !== gained || fallen(s);
  const over = (s: GameState) => took(s) || s.credited >= until;
  const walk: Walk = (s, to) => {
    for (let t = s.clock!; t < to; t = s.clock!) {
      const next = advanceTo(s, Math.min(to, t + LOOK_MS));
      if (!took(next)) {
        s = next;
        if (over(s)) return s;
        continue;
      }
      for (let u = t; !took(s); ) s = advanceTo(s, (u = Math.min(to, u + 1000)));
      return s;
    }
    return s;
  };
  while (!over(state)) {
    const cycled = sessionAndBreather(state, at, walk);
    state = cycled.state;
    at = cycled.at;
    if (cycled.stopped || over(state)) break;
    at += TENDING_SECONDS * 1000;
    state = tend(advanceTo(state, at), at);
  }
  return took(state) ? state.clock! : Infinity;
}

/** What the plain player bought in a tending, in order, and how many of those buys were the fallback. */
export interface Buying {
  readonly state: GameState;
  readonly bought: readonly Bought[];
  readonly fallbacks: number;
}

/**
 * The plain player's buying in a tending at `at` (spec 05, Pace runner): up
 * to two strength levels, one at a time; its allowance points are bought
 * before, whenever the honey covers one (`tend`). For each affordable purchase, and for
 * buying nothing, it plays a copy forward (`groundTakenAt`); it buys the one
 * that takes ground soonest, if sooner than buying nothing, ties going to the
 * cheaper, then foragers, craft, stingers, brood (`purchases`' order). When no
 * copy takes ground within the horizon, it buys the cheapest affordable
 * purchase: the fallback, counted. Every buy goes through `apply`.
 */
export function buyStrength(state: GameState, at: number, horizon = HORIZON_HOURS): Buying {
  const bought: Bought[] = [];
  let fallbacks = 0;
  while (bought.length < BUYS_A_TENDING) {
    const onSale = affordable(state).filter((p) => p.what !== 'point');
    if (onSale.length === 0) break;
    const nothing = groundTakenAt(state, at, horizon);
    const timed = onSale.map((p) => ({ p, at: groundTakenAt(act(state, p.action), at, horizon) }));
    const soonest = timed.reduce((best, t) => (t.at < best.at ? t : best));
    let pick = soonest.at < nothing ? soonest.p : null;
    if (soonest.at === Infinity && nothing === Infinity) {
      pick = onSale[0]!;
      fallbacks++;
    }
    if (!pick) break;
    state = act(state, pick.action);
    bought.push(pick.what);
  }
  return { state, bought, fallbacks };
}
