/**
 * Where the hive plays itself out: every second of credited focus and of a
 * breather passes through `play`, and held away time only once the honesty
 * report credits it; tending and a paused session play nothing (engine.ts).
 * The simulation (spec 02, The tended hive, Each step) advances in whole
 * one-second steps: hatch, harvest (the layers first), build up (the build-up order's first
 * building, then the cells), strike, take and recover, lay wax and raise
 * scaffolds, fly her husks (her push
 * back, `husks.ts`, on a shell that sends them), then raise a site (`raisable`). The hive's strength (spec 05) quickens the hatching (brood,
 * with the Queen's Quickening, spec 06) and each soldier's strike
 * (stingers). The step the shell's heart is taken records the defeat and pays its bounty
 * (`defeat`); the rest of the time plays on (`afterFall`), her husks stopped. Taking a reliquary pays
 * (`takeReliquaries`), and taking a fallen shell's last cell completes her (`complete`). Every rule
 * reads that shell's table entry (`SHELLS`): its grid and holds.
 * Pure.
 */
import { add, D, sub, type Num } from './num';
import { harvestOrder, harvestRate, hatchRate } from './hive';
import { castesOf, hatchInto, roomIn, wholeBees, type Room } from './caste-mix';
import { builderPosts, builtUp, warmthOf, wayToFront, type BuilderPost, type Warmth } from './warmth';
import { builderRates, nursing } from './workplaces';
import { stintOn, worked as stintWorked } from './build-up';
import { counting } from './tally';
import { fallen, frontOf } from './front';
import { strikePlan, type StrikePlan } from './strike';
import { heartOf, type Cell } from './map';
import { shellOf } from './shells';
import { scattered } from './beeline';
import { complete, defeat } from './ladder';
import { reliquariesOf, takeReliquaries } from './reliquaries';
import { afterFall } from './after-fall';
import { achievementFactor } from './achievements';
import { harvesting, huskPace } from './rates';
import { regnumReach } from './regnum';
import { builderWork, honeyPerWorker, strikePerSoldier, waxPerWorker } from './strength';
import { alarmOf, byWaxIn, chandleryLevels, flown, huskTakes, laid, layersIn, layersOn, scaffolded, struckable, struckWalls, takenWalls, wallsCap, wallsKept, wallsOn, waxGained, type Laying } from './husks';
import { TUNING } from './tuning';
import { unlined, type BuildingLevels, type CellLevels, type CellWalls, type GameState } from './state';
import { raisable, type Site } from './placement';
import { CHANGES_KEPT, type HandChange } from './hive-state';
import { shellCells, writeBack, type ShellCell } from './shell-cells';
import { takenBack } from './her-again';
import { chilledBy, nearestTo, raumLevels, sendersOf, thinnedBy, wallsCapOn, wokenOn, type Sender } from './demon-rules';

const STEP_MS = 1000;

/** How far the hive is into its next step, 0 to just under 1: the play carried toward it. It follows the breather's rate and holds while nothing plays. */
export const stepShare = (state: GameState): number => Math.max(0, Math.min(1, state.hive.carry / STEP_MS));

/**
 * The hive played for `seconds` of simulated time: as many whole one-second
 * steps as it and the carried remainder make, the rest carried. Time is
 * counted in whole milliseconds, so many small advances equal one large one.
 * The step the shell's heart is taken records the defeat and pays the
 * bounty; the time after it plays on (`afterFall`), on the scouted shell or
 * on hers.
 */
export function play(state: GameState, seconds: number): GameState {
  if (!(seconds > 0) || !Number.isFinite(seconds)) return state;
  return playMs(state, Math.round(seconds * STEP_MS));
}

/** `play` in whole milliseconds. */
function playMs(state: GameState, ms: number): GameState {
  if (!(ms > 0)) return state;
  const total = state.hive.carry + ms;
  const steps = Math.floor(total / STEP_MS);
  let carry = total - steps * STEP_MS;
  if (steps === 0) return { ...state, hive: { ...state.hive, carry } };
  const shell = shellOf(state);
  const heart = heartOf(shell);
  const cells: Record<string, Cell> = { ...state.map.cells };
  const { orders } = state;
  let beeline = orders.beeline;
  // Strength changes only in tending, so between calls: read once here, it holds for the whole play.
  const each = strikePerSoldier(state);
  const perWorker = honeyPerWorker(state.strength);
  const work = builderWork(state.strength);
  const perLayer = waxPerWorker(state);
  // Her husks (spec 02, The tended hive, Push back): none on a shell that sends none, and with them no wax; none once her heart is gone (spec 06, Between shells: Completion).
  const table = fallen(state) ? null : shell.husks;
  // Her reliquaries (spec 06, Between shells), and the royal jelly and ladder a reliquary or her completion changes as the play goes.
  const relics = reliquariesOf(shell, state.map);
  let taking = state.hive.reliquaries;
  let ladder = state.ladder;
  let jelly: Num = state.jelly;
  const harvest = harvesting(state);
  const hatching = achievementFactor(state, 'hatching');
  const expansion = achievementFactor(state, 'expansion');
  const pace = huskPace(state);
  // Regnum's cells are ground the hive began on, so her alarm counts from them.
  const began = regnumReach(shell, state.regnum);
  let { brood, builders, nurses, raising, played, gained, lost, cellsTaken, cellsLost, fellAt } = state.hive;
  // The cells that changed hands, each with the step it happened at: kept for the session's line.
  const changes: HandChange[] = [...state.hive.changes];
  let honey = state.honey;
  let levels: CellLevels = state.levels;
  let buildingLevels: BuildingLevels = state.buildingLevels;
  let buildUp = orders.buildUp;
  // The milliseconds left to play after the step her heart is taken in, or null while it stands.
  let rest: number | null = null;
  let { deployed, buildingsLost } = state.hive;
  // What the hive does by itself, counted for the return report (`tally.ts`).
  const t = counting(state.hive.tally);
  let buildings = state.buildings;
  let sites = state.sites;
  // The demons the attempt has woken: once woken, awake for the rest of it (spec 02, Demons).
  let woken = wokenOn(shell, cells, state.woken);
  // The levels the buildings act at, Raum's throw counted.
  let acting = raumLevels(shell, cells, buildings, buildingLevels, woken);
  let walls: CellWalls = state.walls;
  let husks = state.husks;
  // Her push back, kept with the ground: her alarm, what a cell can hold and keeps (fewer where Vinea thins it), the chandleries' levels, the hive's cells a husk may strike, and her demons sending husks of their own.
  let [alarm, cap, chandleries] = [0, 0, 0];
  let edge: string[] = [];
  let thinned: ReadonlySet<string> = new Set();
  let senders: Sender[] = [];
  const keptOn = (key: string): number => wallsKept(orders.keep, wallsCapOn(cap, thinned, key));
  // What holds until ground changes hands, a level rises or a building stands: the sites that may be raised, the harvest order, the front, the cells worked, each caste's room, the warmth, and where the builders and nurses work.
  let ready: Site[] = [];
  let order = harvestOrder(shell, cells, buildings, harvest, levels, state.combs, woken);
  let front: string[] = [];
  let worked: ShellCell[] = [];
  let room: Room = roomIn(shell, cells, levels, buildings, acting, state.combs);
  let warm: Warmth = warmthOf(shell, cells, levels, chilledBy(shell, cells));
  let rates: number[] = [];
  // The builders' posts on cells: all of them, or those the build-up order's stint leaves.
  let allOnCells: BuilderPost[] = [];
  let restOnCells: BuilderPost[] = [];
  let way: ReadonlySet<string> = new Set();
  let hatch = 0;
  // The cells worked by key, kept with the ground; the strike, kept until the ground or the soldiers change.
  let onKey = new Map<string, ShellCell>();
  let plan: StrikePlan | null = null;
  let planned = -1;
  const aimed = (soldiers: number): StrikePlan =>
    strikePlan(shell, cells, soldiers, {
      warmth: warm,
      aim: orders.aim,
      beeline: scattered(state) ? null : (beeline?.cells ?? null),
      each,
      recovery: (k) => onKey.get(k)!.recovery,
      hold: (k) => onKey.get(k)!.hold,
    });
  const nursed = (): void => {
    hatch = hatchRate(nursing(buildings, acting, warm, nurses), state.strength, state.queen, state.vows, hatching);
  };
  const posted = (): void => {
    rates = builderRates(buildings, acting, warm, builders, work);
    allOnCells = builderPosts(shell, cells, levels, way, rates);
    restOnCells = builderPosts(shell, cells, levels, way, rates.slice(Math.min(TUNING.raising.builders, rates.length)));
  };
  const survey = (): void => {
    woken = wokenOn(shell, cells, woken);
    acting = raumLevels(shell, cells, buildings, buildingLevels, woken);
    ready = raisable(shell, cells, sites);
    order = harvestOrder(shell, cells, buildings, harvest, levels, state.combs, woken);
    front = frontOf(shell, cells);
    worked = shellCells(shell, cells, front, state.vows, expansion);
    room = roomIn(shell, cells, levels, buildings, acting, state.combs);
    warm = warmthOf(shell, cells, levels, chilledBy(shell, cells));
    way = wayToFront(shell, cells, warm, front);
    posted();
    nursed();
    onKey = new Map(worked.map((c) => [c.key, c]));
    plan = null;
    workers = -1;
    if (table === null) return;
    alarm = alarmOf(shell, cells, state.vows, began);
    cap = wallsCap(buildings, acting);
    chandleries = chandleryLevels(buildings, acting);
    edge = struckable(shell, cells);
    thinned = thinnedBy(shell, cells);
    senders = sendersOf(shell, cells, state.session.mode === 'breather', woken);
  };
  // The hive's cells a husk may strike, the one it strikes first first: read afresh, since the wax moves every second.
  const byWax = (): string[] => byWaxIn(shell, edge, walls);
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
      Object.assign(t, { hatched: t.hatched + hatched, nursesHatched: t.nursesHatched + kept.nurses - nurses, buildersHatched: t.buildersHatched + kept.builders - builders });
      if (kept.builders !== builders) {
        builders = kept.builders;
        posted();
      }
      if (kept.nurses !== nurses) {
        nurses = kept.nurses;
        nursed();
      }
    }
    // The soldiers' share is kept every second: the pool splits afresh.
    const bees = castesOf({ brood, builders, nurses }, orders, room.soldiers);
    // 2. Harvest: the layers first, where the front wants wax, then the rest make honey.
    const laying: Laying[] = table === null ? [] : layersOn(byWax(), walls, bees.workers);
    const making = bees.workers - layersIn(laying);
    if (making !== workers) {
      workers = making;
      rate = D(harvestRate(order, workers, perWorker));
    }
    honey = add(honey, rate);
    t.made = add(t.made, rate);
    // 3. Build up: the build-up order's first building, while the honey keeps its builders there, then the cells.
    const stint = stintOn(buildUp, { shell, cells: levels, buildings, levels: buildingLevels }, rates, honey, raising);
    raising = stint?.paid ?? false;
    if (stint !== null && !stint.paid) t.waited++;
    let rose = false;
    if (stint?.paid) {
      honey = sub(honey, stint.need);
      t.builtUpHoney = add(t.builtUpHoney, stint.need);
      const done = stintWorked(buildingLevels, stint);
      buildingLevels = done.levels;
      if (done.rose) {
        const kind = buildings[stint.cell]!;
        t.builtUp = { ...t.builtUp, [kind]: t.builtUp[kind] + 1 };
        buildUp = buildUp.filter((_, j) => j !== stint.index);
        rose = true;
      }
    }
    const up = builtUp(levels, stint?.paid ? restOnCells : allOnCells);
    levels = up.levels;
    t.levels += up.risen;
    if (up.rose || rose) {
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
      for (const key of taken) changes.push({ step: played, won: true, cell: key });
      // Each starts with walls for one husk as her alarm now stands, and one more a chandlery level, full (spec 02, Push back).
      if (table !== null) {
        const now = alarmOf(shell, cells, state.vows, began);
        for (const key of taken) walls = { ...walls, [key]: takenWalls(table, now, wallsCapOn(cap, thinned, key), chandleries) };
      }
      // The beeline is done when its last cell is taken (spec 04, The beeline).
      if (beeline !== null && taken.has(beeline.cells.at(-1)!)) beeline = null;
      gained = played;
      cellsTaken += taken.size;
      // A reliquary pays once an attempt: royal jelly on its first take ever, a cache of honey after.
      const relic = takeReliquaries(shell, relics, taken, taking, ladder, state.vows);
      if (relic !== null) {
        ({ taking, ladder } = relic);
        jelly = add(jelly, D(relic.jelly));
        honey = add(honey, D(relic.honey));
        Object.assign(t, { reliquaries: t.reliquaries + relic.count, reliquaryJelly: t.reliquaryJelly + relic.jelly, reliquaryHoney: add(t.reliquaryHoney, D(relic.honey)) });
      }
      if (taken.has(heart)) {
        fellAt = played;
        carry = 0;
        rest = total - (i + 1) * STEP_MS;
        break;
      }
      // Her last cell taken, her heart gone: her completion (spec 06, Between shells).
      if (cells[heart]!.side === 'hive' && !Object.values(cells).some((c) => c.side === 'shell')) {
        const done = complete({ ...state, ladder, jelly });
        ({ ladder, jelly } = done);
        t.completionJelly += done.paid;
      }
      survey();
    }
    // 6. Recover: her cells.
    for (const c of worked) if (c.hold < c.full) c.hold = Math.min(c.full, c.hold + c.recovery);
    // 7. Wax: the layers lay it, then the hive raises the scaffolds the honey covers.
    if (table !== null) {
      const before = walls;
      walls = laid(walls, laying, cells, warm, perLayer);
      t.waxLaid += waxGained(before, walls, laying);
      const raised = scaffolded(table, byWax(), walls, keptOn, honey, alarm);
      walls = raised.walls;
      honey = raised.honey;
      Object.assign(t, { scaffolds: t.scaffolds + raised.raised, scaffoldHoney: add(t.scaffoldHoney, raised.spent) });
    }
    // Her husks: one sent when due, toward the cell with the least wax, and her demons' toward the front's cell nearest each; each that arrives strikes once, a demon's still gone the nearest to it.
    if (table !== null) {
      const flight = flown(shell, husks, table, alarm, byWax()[0], pace, senders);
      husks = flight.husks;
      for (const { target, from } of flight.arriving) {
        const now = byWax();
        const key = now.includes(target) ? target : from === undefined ? now[0] : nearestTo(shell, from, now);
        // A husk with no cell of the front to strike dies.
        if (key === undefined) continue;
        t.husksCame++;
        const left = struckWalls(wallsOn(walls, key), huskTakes(table, alarm));
        t.wallsEmptied += wallsOn(walls, key).scaffolds - (left?.scaffolds ?? 0);
        if (left !== null) {
          walls = { ...walls, [key]: left };
          t.husksDied++;
          continue;
        }
        t.lostTo = { ...t.lostTo, [key]: (t.lostTo[key] ?? 0) + 1 };
        // Too little wax: hers again at part of its full hold, its walls gone; it keeps its level, and a building on it stands down to a site.
        writeBack(cells, worked);
        ({ walls, buildings, sites, buildUp, buildingsLost } = takenBack(shell, cells, key, table.back, { walls, buildings, sites, buildUp, buildingsLost }));
        lost = played;
        cellsLost++;
        changes.push({ step: played, won: false, cell: key });
        survey();
        // The nurses and builders past the room left are workers and soldiers again (spec 04, The tended hive).
        nurses = Math.min(nurses, room.nurses);
        builders = Math.min(builders, room.builders);
        posted();
        nursed();
      }
    }
    // Raising, at most one a step: the site nearest the Heart whose ground is held, at the level it holds.
    const site = ready[0];
    if (site === undefined) continue;
    buildings = { ...buildings, [site.key]: site.kind };
    sites = Object.fromEntries(Object.entries(sites).filter(([k]) => k !== site.key));
    deployed = { ...deployed, [site.kind]: deployed[site.kind] + 1 };
    // The holds worked so far are written back first: the survey reads them from the cells.
    writeBack(cells, worked);
    survey();
  }
  writeBack(cells, worked);
  // A beeline done takes an aim of `beeline` back to the aim it was drawn over (`unlined`), which acted from the second its last cell was taken.
  const newOrders = beeline === orders.beeline && buildUp === orders.buildUp ? orders : { ...(beeline === orders.beeline ? orders : unlined(orders)), buildUp };
  const out: GameState = {
    ...state,
    ladder,
    jelly,
    honey,
    orders: newOrders,
    buildings,
    sites,
    buildingLevels,
    levels,
    map: { ...state.map, cells },
    woken,
    walls,
    husks,
    hive: { brood, builders, nurses, raising, carry, played, gained, lost, cellsTaken, cellsLost, fellAt, changes: changes.length === state.hive.changes.length ? state.hive.changes : changes.slice(-CHANGES_KEPT), deployed, buildingsLost, tally: { ...t }, reliquaries: taking },
  };
  return rest === null ? out : afterFall({ ...out, ...defeat(out) }, rest, playMs);
}
