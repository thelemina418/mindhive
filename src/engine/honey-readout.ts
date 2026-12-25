/**
 * The panel's honey (spec 09, Honey; The panel): what the workers make now,
 * what of it goes to wax and what is kept, and what the ground held would
 * make with every place on it taken; and the held deposits, one row a yield,
 * each with the comb that gains most next. A comb's gain is what the next
 * second makes, the workers it asks gone from the hive. Pure.
 */
import { combAsksOn, combOf, heldDeposit, mayRaiseComb, raiseComb } from './combs';
import { countedOn } from './cell-levels';
import { byKey } from './front';
import { harvestOrderOf, harvestRate, honeyRate, layingNow } from './hive';
import { layRate, scaffoldPrice, wallsOn, waxPerWorker } from './husks';
import { workingNow } from './levers';
import { depthOf, type Yield } from './map';
import { toNumber } from './num';
import { groundPlaces } from './places';
import { shellOf } from './shells';
import { bees } from './training';
import { TUNING } from './tuning';
import type { GameState } from './state';
import { alarm } from './walls';

/** The honey a second the ground held would make with a worker in every place and none crowding. */
export const groundHoney = (state: GameState): number => harvestRate(harvestOrderOf(state), groundPlaces(state), workingNow(state).heart.each);

/** The honey a second going to wax: what the scaffolds the workers are filling cost, each spread over the time its wall's wax takes to lay. The hive pays for a scaffold whole, as it raises it; a second's payments would jump between nothing and a wall. None on a shell that sends no husks. */
export function waxHoney(state: GameState): number {
  const shell = shellOf(state);
  const { husks } = shell;
  if (husks === null) return 0;
  const counted = countedOn(shell, state.map.cells, state.levels);
  const now = alarm(state);
  const perWorker = waxPerWorker(state);
  return layingNow(state).reduce((n, l) => n + (layRate(l, counted, perWorker) / TUNING.wax.wall) * scaffoldPrice(husks, wallsOn(state.walls, l.key).scaffolds, now), 0);
}

/** The hive's honey a second, whole: `made` is `kept` and `wax` together; `ground` is what the ground held would make with every place taken, `short` the workers that would take the places still free, and `crowd` those there is no place for. */
export interface HoneyReadout {
  readonly made: number;
  readonly kept: number;
  readonly wax: number;
  readonly ground: number;
  readonly short: number;
  readonly crowd: number;
}

export function honeyReadout(state: GameState): HoneyReadout {
  const made = toNumber(honeyRate(state));
  const wax = Math.min(made, waxHoney(state));
  const places = groundPlaces(state);
  const { workers } = bees(state);
  return { made, kept: made - wax, wax, ground: groundHoney(state), short: Math.max(0, places - workers), crowd: Math.max(0, workers - places) };
}

/** A held deposit and its comb: its level now, the workers its next asks, whether it may be raised, and what that gains a second: at once, and with every place on the ground taken. */
export interface DepositReadout {
  readonly key: string;
  readonly yield: Yield;
  readonly comb: number;
  readonly asks: number;
  readonly may: boolean;
  readonly gain: number;
  readonly full: number;
}

/** The deposits of one yield the hive holds, the nearest the Heart first, so that a comb raised moves no row, and the one whose comb gains most next (`best`). */
export interface YieldReadout {
  readonly yield: Yield;
  readonly deposits: readonly DepositReadout[];
  readonly best: DepositReadout;
}

/** The comb of `of` that gains most next: the most honey at once of those the hive has the workers for; with none it has, the one that asks fewest. Ties to the fewer workers asked, then by key. */
export function bestComb(of: readonly DepositReadout[]): DepositReadout | null {
  const can = of.filter((d) => d.may);
  const by = can.length > 0 ? (a: DepositReadout, b: DepositReadout) => b.gain - a.gain || a.asks - b.asks : (a: DepositReadout, b: DepositReadout) => a.asks - b.asks || b.full - a.full;
  return [...(can.length > 0 ? can : of)].sort((a, b) => by(a, b) || byKey(a.key, b.key))[0] ?? null;
}

/** Every deposit the hive holds, by yield, the highest first. */
export function depositReadout(state: GameState): readonly YieldReadout[] {
  const { cells } = state.map;
  const shell = shellOf(state);
  const made = toNumber(honeyRate(state));
  const ground = groundHoney(state);
  const held = Object.keys(cells)
    .filter((key) => heldDeposit(state, key))
    .map((key): DepositReadout => {
      const raised = raiseComb(state, key);
      return {
        key,
        yield: cells[key]!.yield,
        comb: combOf(state, key),
        asks: combAsksOn(state, key),
        may: mayRaiseComb(state, key),
        gain: toNumber(honeyRate(raised)) - made,
        full: groundHoney(raised) - ground,
      };
    })
    .sort((a, b) => b.yield - a.yield || depthOf(shell, a.key) - depthOf(shell, b.key) || byKey(a.key, b.key));
  const yields = [...new Set(held.map((d) => d.yield))];
  return yields.map((y): YieldReadout => {
    const deposits = held.filter((d) => d.yield === y);
    return { yield: y, deposits, best: bestComb(deposits)! };
  });
}
