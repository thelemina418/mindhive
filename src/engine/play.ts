/**
 * Where the hive plays itself out: every second of credited focus and of a
 * breather passes through `play`, and held away time only once the honesty
 * report credits it; tending and a paused session play nothing (engine.ts).
 * The simulation (spec 02, The tended hive, Each step) advances in whole
 * one-second steps: hatch, harvest, build up, strike, take and recover, then
 * raise a site (`raisable`). No shell pushes back until her push back is
 * built (#344). The hive's strength (spec 05) quickens the hatching (brood,
 * with the Queen's Quickening, spec 06) and each soldier's strike
 * (stingers); each planet's blessing (spec 07) one rate, read at the call's
 * planet levels. It stops once the shell attempted has fallen: the step its
 * heart is taken records the defeat and pays its bounty (`defeat`), and from
 * then on the time played pays the shell's tribute and changes nothing else
 * (spec 06, Tribute). Every rule reads that shell's table entry (`SHELLS`):
 * its grid and holds.
 * Pure.
 */
import { add, D, gte, sub } from './num';
import { points, pointsUsed, price } from './buildings';
import { harvestOrder, harvestRate, hatchRate } from './hive';
import { castesOf, hatchInto, roomIn, wholeBees, type Room } from './caste-mix';
import { builderPosts, builtUp, warmthOf, wayToFront, type BuilderPost, type Warmth } from './warmth';
import { byKey, fallen, frontOf, shellRecovery, spurStrike } from './front';
import { strikePlan, type StrikePlan } from './strike';
import { depthOf, fullShellHold, heartOf, type Cell } from './map';
import { shellOf, type Shell } from './shells';
import { scattered } from './rally';
import { defeat, tribute } from './ladder';
import { harvesting, rateFactor } from './blessings';
import { allowanceTotal, builderWork, honeyPerWorker, strikePerSoldier } from './strength';
import { TUNING } from './tuning';
import { forbids } from './vows';
import type { BuildingKind, Buildings, CellLevels, GameState, VowId } from './state';

const STEP_MS = 1000;

/** A shell cell the steps work on: on the front, or short of its full hold, with its recovery before harrying. Holds are plain numbers within a play. */
interface ShellCell {
  readonly key: string;
  readonly full: number;
  readonly recovery: number;
  hold: number;
}

/** The shell cells a play works on: the front, and every shell cell recovering, at the recovery a mending elite, `vows` and ☿'s blessing (`expansion`) leave it. */
function shellCells(shell: Shell, cells: Readonly<Record<string, Cell>>, front: readonly string[], vows: readonly VowId[], expansion: number): ShellCell[] {
  const onFront = new Set(front);
  const out: ShellCell[] = [];
  for (const [key, cell] of Object.entries(cells)) {
    if (cell.side !== 'shell') continue;
    const full = fullShellHold(shell, key).toNumber();
    const hold = cell.hold.toNumber();
    if (onFront.has(key) || hold < full) out.push({ key, full, recovery: shellRecovery(shell, cells, key, vows, expansion), hold });
  }
  return out;
}

/** `cells` with the worked holds written back, where they moved and the cell is still hers. */
function writeBack(cells: Record<string, Cell>, shell: readonly ShellCell[]): void {
  for (const c of shell) {
    const cell = cells[c.key]!;
    if (cell.side === 'shell' && cell.hold.toNumber() !== c.hold) cells[c.key] = { ...cell, hold: D(c.hold) };
  }
}

/** A site the hive may raise: its cell, its kind, and the honey and points it costs. */
interface Site {
  readonly key: string;
  readonly kind: BuildingKind;
  readonly price: number;
  readonly points: number;
}

/**
 * The sites deployment looks at (spec 04, Raising): each on held ground, of a
 * kind no vow forbids (Unwalled's fort), whose points fit the allowance's
 * `free` points, nearest the Heart first (lowest depth, then key). The first
 * the honey covers is raised, so one it can't pay never holds the others back.
 */
function raisable(shell: Shell, cells: Readonly<Record<string, Cell>>, sites: Buildings, free: number, vows: readonly VowId[]): Site[] {
  const out: Site[] = [];
  for (const [key, kind] of Object.entries(sites)) {
    if (cells[key]?.side !== 'hive' || forbids(vows, kind) || points(kind) > free) continue;
    out.push({ key, kind, price: price(shell, kind), points: points(kind) });
  }
  return out.sort((a, b) => depthOf(shell, a.key) - depthOf(shell, b.key) || byKey(a.key, b.key));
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
  const { orders } = state;
  let rally = orders.rally;
  // Strength changes only in tending, so between calls: read once here, it holds for the whole play. So do the allowance and the blessings: focus splits a call where a planet reaches a level and plays each part at the levels it starts at (`creditAndPlay`), so a level counts from the next played second.
  const each = strikePerSoldier(state);
  const perWorker = honeyPerWorker(state.strength);
  const work = builderWork(state.strength);
  const budget = allowanceTotal(state);
  const honeyBlessed = harvesting(state);
  const expansion = rateFactor(state, 'Mercury');
  const hatching = rateFactor(state, 'Jupiter');
  let { brood, builders, nurses, played, gained, lost, cellsTaken, cellsLost, fellAt } = state.hive;
  let honey = state.honey;
  let levels: CellLevels = state.levels;
  // The state with the defeat, once the heart is taken: recorded and its bounty paid at that step, its tribute after.
  let won: GameState | null = null;
  let { deployed, buildingsLost } = state.hive;
  let buildings = state.buildings;
  let sites = state.sites;
  const used = pointsUsed(buildings);
  let spent = 0;
  // What holds until ground changes hands, a cell rises a level or a building stands: the sites that may be raised, the cheapest of them, the harvest order, the front, the cells worked, each caste's room and where the builders build up.
  let ready: Site[] = [];
  let cheapest = Infinity;
  let order = harvestOrder(shell, cells, buildings, honeyBlessed, levels);
  let front: string[] = [];
  let worked: ShellCell[] = [];
  let room: Room = roomIn(shell, cells, levels, buildings);
  let building: BuilderPost[] = [];
  let way: ReadonlySet<string> = new Set();
  let hatch = hatchRate(nurses, state.strength, state.queen, state.vows, hatching);
  // The warmth over the held ground, each front cell's spur factor and the cells worked by key, kept with the ground; the strike, kept until the ground or the soldiers change.
  let warm: Warmth = warmthOf(shell, cells, levels);
  let spurred: (key: string) => number = () => 1;
  let onKey = new Map<string, ShellCell>();
  let plan: StrikePlan | null = null;
  let planned = -1;
  const aimed = (soldiers: number): StrikePlan =>
    strikePlan(shell, cells, soldiers, { warmth: warm, push: orders.push, rally: scattered(state) ? null : rally, each, spurred, recovery: (k) => onKey.get(k)!.recovery, hold: (k) => onKey.get(k)!.hold });
  const posted = (): void => {
    building = builderPosts(shell, cells, levels, way, builders, work);
  };
  const survey = (): void => {
    ready = raisable(shell, cells, sites, budget - used - spent, state.vows);
    cheapest = Math.min(...ready.map((c) => c.price));
    order = harvestOrder(shell, cells, buildings, honeyBlessed, levels);
    front = frontOf(shell, cells);
    worked = shellCells(shell, cells, front, state.vows, expansion);
    room = roomIn(shell, cells, levels, buildings);
    warm = warmthOf(shell, cells, levels);
    way = wayToFront(shell, cells, warm, front);
    posted();
    onKey = new Map(worked.map((c) => [c.key, c]));
    const spurs = new Map(front.map((k) => [k, spurStrike(shell, buildings, k)]));
    spurred = (k) => spurs.get(k)!;
    plan = null;
    workers = -1;
  };
  let workers = -1;
  let rate = D(0);
  survey();
  for (let i = 0; i < steps; i++) {
    played++;
    // 1. Hatch: each whole bee joins the kept castes short of what they want, in the mix's order, else the workers and soldiers.
    const was = wholeBees(brood);
    brood += hatch;
    const hatched = wholeBees(brood) - was;
    if (hatched > 0) {
      const kept = hatchInto({ nurses, builders }, hatched, orders, room);
      if (kept.builders !== builders) {
        builders = kept.builders;
        posted();
      }
      if (kept.nurses !== nurses) {
        nurses = kept.nurses;
        hatch = hatchRate(nurses, state.strength, state.queen, state.vows, hatching);
      }
    }
    // The soldiers' share is kept every second: the pool splits afresh.
    const bees = castesOf({ brood, builders, nurses }, orders, room.use);
    // 2. Harvest.
    if (bees.workers !== workers) {
      workers = bees.workers;
      rate = D(harvestRate(order, workers, perWorker));
    }
    honey = add(honey, rate);
    // 3. Build up.
    const up = builtUp(levels, building);
    levels = up.levels;
    if (up.rose) {
      writeBack(cells, worked);
      survey();
    }
    // 4. Strike across the edges, and 5. take.
    if (plan === null || planned !== bees.soldiers) {
      plan = aimed(bees.soldiers);
      planned = bees.soldiers;
    }
    const struck = plan;
    const taken = new Set<string>();
    for (const { key, strike } of struck.front) {
      if (strike === 0) continue;
      const c = onKey.get(key)!;
      c.hold -= strike;
      if (c.hold <= 0) taken.add(key);
    }
    if (taken.size > 0) {
      writeBack(cells, worked);
      // A cell taken keeps the level it had, if the hive held it before (`levels` is kept beside the map).
      for (const key of taken) cells[key] = { ...cells[key]!, side: 'hive', hold: D(TUNING.holds.hive) };
      // The rally marker clears when its cell is taken (spec 04, The tended hive, Orders).
      if (rally !== null && taken.has(rally)) rally = null;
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
    // 6. Recover: her cells, the harried one less.
    for (const c of worked) if (c.hold < c.full) c.hold = Math.min(c.full, c.hold + (c.key === struck.lead ? c.recovery * (1 - struck.cut) : c.recovery));
    // Deployment, at most one a step: the site nearest the Heart whose ground is held and whose honey and points are free.
    if (ready.length === 0 || !gte(honey, cheapest)) continue;
    const site = ready.find((c) => gte(honey, c.price))!;
    honey = sub(honey, site.price);
    buildings = { ...buildings, [site.key]: site.kind };
    sites = Object.fromEntries(Object.entries(sites).filter(([k]) => k !== site.key));
    spent += site.points;
    deployed = { ...deployed, [site.kind]: deployed[site.kind] + 1 };
    // The holds worked so far are written back first: the survey reads them from the cells.
    writeBack(cells, worked);
    survey();
  }
  writeBack(cells, worked);
  return {
    ...state,
    ...(won && { ladder: won.ladder, jelly: won.jelly }),
    honey,
    ...(rally !== orders.rally && { orders: { ...orders, rally } }),
    buildings,
    sites,
    levels,
    map: { ...state.map, cells },
    hive: { brood, builders, nurses, carry, played, gained, lost, cellsTaken, cellsLost, fellAt, deployed, buildingsLost },
  };
}

/** A fallen shell's `state` after `ms` more milliseconds played: its tribute paid, and nothing else changed. */
function paysTribute(state: GameState, ms: number): GameState {
  const paid = tribute(state.ladder.defeats, ms);
  return paid.eq(0) ? state : { ...state, jelly: add(state.jelly, paid) };
}
