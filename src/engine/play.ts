/**
 * Where the hive plays itself out: every second of credited focus and of a
 * breather passes through `play`, held away time only once the honesty
 * report credits it, and an open page's wall-clock time through `openTo`
 * (engine.ts). The simulation (spec 02) advances in whole one-second steps:
 * hatch, harvest, strike, take, recover. It stops once Lilith has fallen.
 * Pure.
 */
import { add, D } from './num';
import { castes, harvestOrder, harvestRate, hatchRate } from './hive';
import { fallen, frontOf, shellRecovery, strikeOn } from './front';
import { depthOf, fullShellHold, LILITH_HEART, type Cell } from './map';
import { TUNING } from './tuning';
import type { GameState } from './state';

const STEP_MS = 1000;

/** A shell cell the steps work on: on the front, or short of its full hold. Holds are plain numbers within a play. */
interface Live {
  readonly key: string;
  readonly depth: number;
  readonly full: number;
  readonly recovery: number;
  readonly onFront: boolean;
  hold: number;
}

/** The shell cells a play works on: the front, and every shell cell recovering. */
function live(cells: Readonly<Record<string, Cell>>): Live[] {
  const onFront = new Set(frontOf(cells));
  const out: Live[] = [];
  for (const [key, cell] of Object.entries(cells)) {
    if (cell.side !== 'shell') continue;
    const full = fullShellHold(key).toNumber();
    const hold = cell.hold.toNumber();
    if (onFront.has(key) || hold < full) out.push({ key, depth: depthOf(key), full, recovery: shellRecovery(key), onFront: onFront.has(key), hold });
  }
  return out;
}

/** `cells` with the live cells' worked holds written back, where they moved. */
function settle(cells: Record<string, Cell>, worked: readonly Live[]): void {
  for (const c of worked) {
    const cell = cells[c.key]!;
    if (cell.side === 'shell' && cell.hold.toNumber() !== c.hold) cells[c.key] = { ...cell, hold: D(c.hold) };
  }
}

/**
 * The hive played for `seconds` of simulated time: as many whole one-second
 * steps as it and the carried remainder make, the rest carried. Time is
 * counted in whole milliseconds, so many small advances equal one large one.
 * Once Lilith's heart is taken nothing more plays and nothing is carried.
 */
export function play(state: GameState, seconds: number): GameState {
  if (!(seconds > 0) || !Number.isFinite(seconds) || fallen(state)) return state;
  const total = state.hive.carry + Math.round(seconds * STEP_MS);
  const steps = Math.floor(total / STEP_MS);
  let carry = total - steps * STEP_MS;
  if (steps === 0) return { ...state, hive: { ...state.hive, carry } };
  const cells: Record<string, Cell> = { ...state.map.cells };
  // The harvest order, hatching and front hold until ground changes hands.
  let order = harvestOrder(cells);
  let hatch = hatchRate(order.length);
  let worked = live(cells);
  let targets = worked.filter((c) => c.onFront);
  let brood = state.hive.brood;
  let honey = state.honey;
  let workers = -1;
  let rate = D(0);
  for (let i = 0; i < steps; i++) {
    brood += hatch;
    const bees = castes(Math.floor(brood));
    if (bees.workers !== workers) {
      workers = bees.workers;
      rate = D(harvestRate(order, workers));
    }
    honey = add(honey, rate);
    const taken = new Set<string>();
    for (const { key, strike } of strikeOn(targets, bees.soldiers)) {
      const c = targets.find((t) => t.key === key)!;
      c.hold -= strike;
      if (c.hold <= 0) taken.add(key);
    }
    for (const c of worked) if (!taken.has(c.key) && c.hold < c.full) c.hold = Math.min(c.full, c.hold + c.recovery);
    if (taken.size === 0) continue;
    settle(cells, worked);
    for (const key of taken) cells[key] = { ...cells[key]!, side: 'hive', hold: D(TUNING.holds.hive) };
    if (taken.has(LILITH_HEART)) {
      carry = 0;
      break;
    }
    order = harvestOrder(cells);
    hatch = hatchRate(order.length);
    rate = D(harvestRate(order, workers));
    worked = live(cells);
    targets = worked.filter((c) => c.onFront);
  }
  settle(cells, worked);
  return { ...state, honey, map: { ...state.map, cells }, hive: { brood, carry } };
}
