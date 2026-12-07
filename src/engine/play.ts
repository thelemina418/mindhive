/**
 * Where the hive plays itself out: every second of credited focus and of a
 * breather passes through `play`, and held away time only once the honesty
 * report credits it; tending and a paused session play nothing (engine.ts).
 * The simulation (spec 02) advances in whole one-second steps:
 * hatch, harvest, strike, take, recover and push back, then deploy from the
 * build plan. The hive's strength (spec 05) quickens the hatching (brood,
 * with the Queen's Quickening, spec 06),
 * each soldier's strike (stingers) and its held ground's recovery (wax). It
 * stops once the shell attempted has fallen: the step its heart is taken
 * records the defeat and pays its bounty (`defeat`), and from then on the
 * time played pays the shell's tribute and changes nothing else (spec 06,
 * Tribute). Every rule reads that shell's table entry (`SHELLS`): its grid,
 * holds and push back.
 * Pure.
 */
import { add, D, sub } from './num';
import { advancePlan, passedOver, points, pointsUsed, price, ready, siteOn } from './buildings';
import { castes, harvestOrder, harvestRate, hatchRate, hatchSoldiers } from './hive';
import { fallen, frontOf, heldRecovery, hiveFrontOf, hiveRecovery, pushedOn, pushKey, shellRecovery, standsFast, strikableFront, strikeOn, type FrontCell, type PushKey } from './front';
import { depthOf, fullShellHold, heartOf, type Cell } from './map';
import { shellOf, type Shell } from './shells';
import { defeat, tribute } from './ladder';
import { allowanceTotal, strengthFactor, strikePerSoldier } from './strength';
import { TUNING } from './tuning';
import type { Buildings, GameState, VowId } from './state';

const STEP_MS = 1000;

/** A shell cell the steps work on: on the front, or short of its full hold. Holds are plain numbers within a play. */
interface ShellCell extends FrontCell {
  readonly full: number;
  readonly recovery: number;
  readonly onFront: boolean;
}

/** A hive cell the steps work on: on the front, or short of its full hold, with the push back on it and what a fort and wax make of its recovery. */
interface HiveCell {
  readonly key: string;
  readonly pushed: number;
  /** What a fort and the wax multiply its recovery by (`heldRecovery`). */
  readonly recoveryFactor: number;
  readonly standsFast: boolean;
  hold: number;
}

/** The shell cells a play works on: the front, and every shell cell recovering. */
function shellCells(shell: Shell, cells: Readonly<Record<string, Cell>>, vows: readonly VowId[]): ShellCell[] {
  const onFront = new Set(frontOf(shell, cells));
  const out: ShellCell[] = [];
  for (const [key, cell] of Object.entries(cells)) {
    if (cell.side !== 'shell') continue;
    const full = fullShellHold(shell, key).toNumber();
    const hold = cell.hold.toNumber();
    if (onFront.has(key) || hold < full) out.push({ key, depth: depthOf(key), full, recovery: shellRecovery(shell, key, vows), onFront: onFront.has(key), hold });
  }
  return out;
}

/** The hive cells a play works on: its front, and every hive cell recovering. */
function hiveCells(shell: Shell, cells: Readonly<Record<string, Cell>>, onFront: ReadonlySet<string>, buildings: Buildings, wax: number): HiveCell[] {
  const out: HiveCell[] = [];
  for (const [key, cell] of Object.entries(cells)) {
    if (cell.side !== 'hive') continue;
    const hold = cell.hold.toNumber();
    if (onFront.has(key) || hold < TUNING.holds.hive) out.push({ key, pushed: pushedOn(shell, cells, key), recoveryFactor: heldRecovery(shell, buildings, key, wax), standsFast: standsFast(key), hold });
  }
  return out;
}

/** `cells` with the worked holds written back, where they moved and the cell is still on the same side. */
function writeBack(cells: Record<string, Cell>, shell: readonly ShellCell[], hive: readonly HiveCell[]): void {
  for (const c of shell) {
    const cell = cells[c.key]!;
    if (cell.side === 'shell' && cell.hold.toNumber() !== c.hold) cells[c.key] = { ...cell, hold: D(c.hold) };
  }
  for (const c of hive) {
    const cell = cells[c.key]!;
    if (cell.side === 'hive' && cell.hold.toNumber() !== c.hold) cells[c.key] = { ...cell, hold: D(c.hold) };
  }
}

/**
 * The hive played for `seconds` of simulated time: as many whole one-second
 * steps as it and the carried remainder make, the rest carried. Time is
 * counted in whole milliseconds, so many small advances equal one large one.
 * Once the shell's heart is taken nothing more plays and nothing is carried:
 * that step records the defeat and pays the bounty, and the time after it,
 * in this play and every later one, pays only tribute (`tribute`).
 */
export function play(state: GameState, seconds: number): GameState {
  if (!(seconds > 0) || !Number.isFinite(seconds)) return state;
  if (fallen(state)) return paysTribute(state, Math.round(seconds * STEP_MS));
  const total = state.hive.carry + Math.round(seconds * STEP_MS);
  const steps = Math.floor(total / STEP_MS);
  let carry = total - steps * STEP_MS;
  if (steps === 0) return { ...state, hive: { ...state.hive, carry } };
  const shell = shellOf(state);
  const heart = heartOf(shell);
  const cells: Record<string, Cell> = { ...state.map.cells };
  const share = state.orders.soldiers / 100;
  // Strength changes only in tending, so between calls: read once here, it holds for the whole play. So does the allowance: focus credits its seconds before playing them, so a level crossed in a call counts from that call's steps.
  const each = strikePerSoldier(state.strength);
  const wax = strengthFactor(state.strength, 'wax');
  const budget = allowanceTotal(state);
  let { brood, soldierBrood, played, gained, lost, cellsTaken, cellsLost, fellAt } = state.hive;
  let honey = state.honey;
  // The state with the defeat, once the heart is taken: recorded and its bounty paid at that step, its tribute after.
  let won: GameState | null = null;
  let { deployed, buildingsLost } = state.hive;
  let buildings = state.buildings;
  let plan = passedOver(state.buildPlan, state.vows);
  let used = pointsUsed(buildings);
  // What holds until ground changes hands or a building stands: the harvest order, hatching, the cells worked, the hive's front, and the next kind's site (undefined until asked).
  let site: string | null | undefined;
  let order = harvestOrder(cells, buildings);
  let hatch = hatchRate(order.length, state.strength, state.queen, state.vows);
  let worked = shellCells(shell, cells, state.vows);
  let hiveFront = hiveFrontOf(shell, cells);
  let held = hiveCells(shell, cells, new Set(hiveFront), buildings, wax);
  const survey = (): void => {
    site = undefined;
    order = harvestOrder(cells, buildings);
    hatch = hatchRate(order.length, state.strength, state.queen, state.vows);
    rate = D(harvestRate(order, workers));
    worked = shellCells(shell, cells, state.vows);
    hiveFront = hiveFrontOf(shell, cells);
    held = hiveCells(shell, cells, new Set(hiveFront), buildings, wax);
    arm();
  };
  // What holds until the soldiers change too: the ground worth striking and the hive's recovery.
  let soldiers = -1;
  let strikable: ShellCell[] = [];
  let recovery = 0;
  // The push's key for each cell worth striking, kept with it: the deposits' depend on the ground.
  let by: PushKey = () => 0;
  const arm = (): void => {
    const onKey = new Map(worked.map((c) => [c.key, c]));
    strikable = strikableFront(shell, cells, soldiers, (key) => onKey.get(key)!, buildings, wax);
    const key = pushKey(shell, cells, state.orders.push, state.orders.rally);
    const keys = new Map(strikable.map((c) => [c.key, key(c.key)]));
    by = (k) => keys.get(k)!;
    recovery = hiveRecovery(soldiers, hiveFront.length);
  };
  let workers = -1;
  let rate = D(0);
  for (let i = 0; i < steps; i++) {
    played++;
    soldierBrood = hatchSoldiers(brood, soldierBrood, hatch, share);
    brood += hatch;
    const bees = castes(brood, soldierBrood);
    if (bees.workers !== workers) {
      workers = bees.workers;
      rate = D(harvestRate(order, workers));
    }
    if (bees.soldiers !== soldiers) {
      soldiers = bees.soldiers;
      arm();
    }
    honey = add(honey, rate);
    const taken = new Set<string>();
    for (const { key, strike } of strikeOn(strikable, soldiers, by, each)) {
      const c = strikable.find((s) => s.key === key)!;
      c.hold -= strike;
      if (c.hold <= 0) taken.add(key);
    }
    if (taken.size > 0) {
      writeBack(cells, worked, held);
      for (const key of taken) cells[key] = { ...cells[key]!, side: 'hive', hold: D(TUNING.holds.hive) };
      gained = played;
      cellsTaken += taken.size;
      if (taken.has(heart)) {
        fellAt = played;
        carry = 0;
        // The rest of this play, after the fall's step, pays tribute as a later play would.
        won = paysTribute({ ...state, ...defeat(state) }, total - (i + 1) * STEP_MS);
        break;
      }
      survey();
    }
    for (const c of worked) if (c.hold < c.full) c.hold = Math.min(c.full, c.hold + c.recovery);
    const lostNow: string[] = [];
    for (const c of held) {
      c.hold = Math.min(TUNING.holds.hive, c.hold + recovery * c.recoveryFactor - c.pushed);
      if (c.hold <= 0) {
        if (c.standsFast) c.hold = 0;
        else lostNow.push(c.key);
      }
    }
    if (lostNow.length > 0) {
      writeBack(cells, worked, held);
      for (const key of lostNow) {
        cells[key] = { ...cells[key]!, side: 'shell', hold: fullShellHold(shell, key) };
        // Its building is lost with it, and its points are free again.
        const kind = buildings[key];
        if (kind === undefined) continue;
        buildings = Object.fromEntries(Object.entries(buildings).filter(([k]) => k !== key));
        used -= points(kind);
        buildingsLost = { ...buildingsLost, [kind]: buildingsLost[kind] + 1 };
      }
      lost = played;
      cellsLost += lostNow.length;
      survey();
    }
    // Deployment, at most one a step: the plan's next kind, once its honey and points are free and it has a site.
    const kind = ready(shell, plan, used, budget, honey, state.vows);
    if (kind === null) continue;
    if (site === undefined) site = siteOn(shell, cells, buildings, kind, state.orders.rally);
    if (site === null) continue;
    honey = sub(honey, price(shell, kind));
    buildings = { ...buildings, [site]: kind };
    used += points(kind);
    deployed = { ...deployed, [kind]: deployed[kind] + 1 };
    plan = passedOver(advancePlan(plan), state.vows);
    // The holds worked so far are written back first: the survey reads them from the cells.
    writeBack(cells, worked, held);
    survey();
  }
  writeBack(cells, worked, held);
  return {
    ...state,
    ...(won && { ladder: won.ladder, jelly: won.jelly }),
    honey,
    buildings,
    buildPlan: plan,
    map: { ...state.map, cells },
    hive: { brood, soldierBrood, carry, played, gained, lost, cellsTaken, cellsLost, fellAt, deployed, buildingsLost },
  };
}

/** A fallen shell's `state` after `ms` more milliseconds played: its tribute paid, and nothing else changed. */
function paysTribute(state: GameState, ms: number): GameState {
  const paid = tribute(state.ladder.defeats, ms);
  return paid.eq(0) ? state : { ...state, jelly: add(state.jelly, paid) };
}
