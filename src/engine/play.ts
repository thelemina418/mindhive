/**
 * Where the hive plays itself out: every second of credited focus and of a
 * breather passes through `play`, and held away time only once the honesty
 * report credits it; tending and a paused session play nothing (engine.ts).
 * The simulation (spec 09, Each second; spec 02, The tended hive, Each step)
 * advances in whole one-second steps, all from the bees the second began
 * with: honey, hatching and training; the cells built up; strike, take and
 * recover; wax laid and scaffolds raised; her husks flown (`husks.ts`, on a
 * shell that sends them). What a building gives its caste is its lever's
 * (`levers.ts`), and nothing about a building changes in here but whether
 * the ground under it is held. The step the shell's heart is taken records
 * the defeat and pays its bounty
 * (`defeat`); the rest of the time plays on (`afterFall`), her husks stopped. Taking a reliquary pays
 * (`takeReliquaries`), and taking a fallen shell's last cell completes her (`complete`). Every rule
 * reads that shell's table entry (`SHELLS`): its grid and holds.
 * Pure.
 */
import { add, D, type Num } from './num';
import { harvestOrder, harvestRate, hatchRate, strikePerSoldier } from './hive';
import { practiceOf, workings, type Workings } from './levers';
import { atWork, castesOf, spareWorkers, trainedOn, wholeBees, type Classes } from './training';
import { builderPosts, builtUp, priorityCells, type BuilderPost } from './builders';
import { countedOn, type Counted } from './cell-levels';
import { counting } from './tally';
import { fallen, frontOf } from './front';
import { sentOver, sighted, type StrikeInput, type StrikePlan } from './strike';
import { heartOf, type Cell } from './map';
import { shellOf } from './shells';
import { scattered } from './beeline';
import { complete, defeat } from './ladder';
import { reliquariesOf, takeReliquaries } from './reliquaries';
import { afterFall } from './after-fall';
import { achievementFactor } from './achievements';
import { harvesting, huskPace } from './rates';
import { regnumReach } from './regnum';
import { alarmOf, byWaxIn, flown, huskTakes, laid, layersIn, layersOn, scaffolded, struckable, struckWalls, takenWalls, wallsCap, wallsKept, wallsOn, waxGained, waxPerWorker, type Laying } from './husks';
import { TUNING } from './tuning';
import { TRAINED, unlined, type CellLevels, type CellWalls, type GameState } from './state';
import { CHANGES_KEPT, type ByCaste, type HandChange } from './hive-state';
import { shellCells, writeBack, type ShellCell } from './shell-cells';
import { takenBack } from './her-again';
import { nearestTo, sendersOf, thinnedBy, wallsCapOn, wokenOn, type Sender } from './demon-rules';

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
  const { buildings } = state;
  // What practice gives the buildings changes only between plays (`creditAndPlay`).
  const practice = practiceOf(state);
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
  let { brood, played, gained, lost, cellsTaken, cellsLost, fellAt, buildingsLost } = state.hive;
  let classes: Classes = { trained: state.hive.trained, training: state.hive.training };
  // The cells that changed hands, each with the step it happened at: kept for the session's line.
  const changes: HandChange[] = [...state.hive.changes];
  let honey = state.honey;
  let levels: CellLevels = state.levels;
  // The milliseconds left to play after the step her heart is taken in, or null while it stands.
  let rest: number | null = null;
  // What the hive does by itself, counted for the return report (`tally.ts`).
  const t = counting(state.hive.tally);
  // The demons the attempt has woken: once woken, awake for the rest of it (spec 02, Demons).
  let woken = wokenOn(shell, cells, state.woken);
  // Each building as it works on the ground now, a stopped one doing nothing.
  const read = (): Workings => workings({ shell, cells, levels, woken }, buildings, practice);
  let works = read();
  let walls: CellWalls = state.walls;
  let husks = state.husks;
  // Her push back, kept with the ground: her alarm, what a cell can hold and keeps (fewer where Vinea thins it), the hive's cells a husk may strike, and her demons sending husks of their own.
  const cap = wallsCap();
  let alarm = 0;
  let edge: string[] = [];
  let thinned: ReadonlySet<string> = new Set();
  let senders: Sender[] = [];
  const keptOn = (key: string): number => wallsKept(orders.keep, wallsCapOn(cap, thinned, key));
  // What holds until a cell's level rises: what each cell counts as, and the harvest order.
  let counted: Counted = countedOn(shell, cells, levels);
  let order = harvestOrder(shell, cells, buildings, harvest, counted, state.combs, woken);
  // What holds until ground changes hands: the front, the cells worked, and the cells of the builders' priority.
  let front: string[] = [];
  let worked: ShellCell[] = [];
  let posts: BuilderPost[] = [];
  let first: ReadonlySet<string> = new Set();
  let hatch = 0;
  // The cells worked by key, kept with the ground; the strike, kept until the ground or the soldiers change.
  let onKey = new Map<string, ShellCell>();
  let plan: StrikePlan | null = null;
  let planned = -1;
  // What the strike reads but the soldiers, kept until the ground or a level changes.
  let sight: { input: StrikeInput; order: ReturnType<typeof sighted> } | null = null;
  const aimed = (soldiers: number): StrikePlan => {
    if (sight === null) {
      const input: StrikeInput = {
        counted,
        aim: orders.aim,
        beeline: scattered(state) ? null : (beeline?.cells ?? null),
        each: strikePerSoldier(state, works),
        recovery: (k) => onKey.get(k)!.recovery,
        hold: (k) => onKey.get(k)!.hold,
      };
      sight = { input, order: sighted(shell, cells, input) };
    }
    return sentOver(sight.order, soldiers, sight.input);
  };
  // What the castes do, read again when a bee is trained or a building changes how it works.
  const cast = (): void => {
    const at = atWork(classes.trained, works);
    hatch = hatchRate(at.nurses * works.nursery.each, state.queen, state.vows, hatching);
    posts = builderPosts(shell, cells, levels, first, at.builders, works.lodge.each);
    if (planned !== at.soldiers) plan = null;
    planned = at.soldiers;
  };
  // What a cell's level changes: how the buildings work, the harvest, and where the builders go.
  const relevel = (): void => {
    works = read();
    counted = countedOn(shell, cells, levels);
    order = harvestOrder(shell, cells, buildings, harvest, counted, state.combs, woken);
    plan = null;
    sight = null;
    workers = -1;
    cast();
  };
  const survey = (): void => {
    woken = wokenOn(shell, cells, woken);
    front = frontOf(shell, cells);
    worked = shellCells(shell, cells, front, state.vows, expansion);
    first = priorityCells(shell, cells, buildings, orders.priority);
    onKey = new Map(worked.map((c) => [c.key, c]));
    relevel();
    if (table === null) return;
    alarm = alarmOf(shell, cells, state.vows, began);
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
    // The bees the second began with do its work. A strike planned on the ground it began with too.
    const bees = castesOf({ brood, trained: classes.trained });
    plan ??= aimed(planned);
    const struck = plan;
    // 1. Honey, the layers taken first where the front wants wax; bees hatch, each a worker; buildings train.
    const laying: Laying[] = table === null ? [] : layersOn(byWax(), walls, bees.workers);
    const making = bees.workers - layersIn(laying);
    if (making !== workers) {
      workers = making;
      rate = D(harvestRate(order, workers, works.heart.each));
    }
    honey = add(honey, rate);
    t.made = add(t.made, rate);
    brood += hatch;
    t.hatched += wholeBees(brood) - bees.total;
    const now = trainedOn(classes, spareWorkers(bees.total, bees.workers), { orders, works });
    const joined = now.trained !== classes.trained && TRAINED.some((c) => now.trained[c] !== classes.trained[c]);
    if (joined) t.trained = Object.fromEntries(TRAINED.map((c) => [c, t.trained[c] + now.trained[c] - classes.trained[c]])) as unknown as ByCaste;
    // 2. Builders raise cells.
    const up = builtUp(levels, posts);
    levels = up.levels;
    t.levels += up.risen;
    classes = now;
    if (up.risen > 0) relevel();
    else if (joined) cast();
    // 3. Strike across the edges, and take.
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
      // Each starts with walls for one husk as her alarm now stands, full (spec 02, Push back).
      if (table !== null) {
        const now = alarmOf(shell, cells, state.vows, began);
        for (const key of taken) walls = { ...walls, [key]: takenWalls(table, now, wallsCapOn(cap, thinned, key)) };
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
    // 4. Recover: her cells.
    for (const c of worked) if (c.hold < c.full) c.hold = Math.min(c.full, c.hold + c.recovery);
    // 5. Wax: the layers lay it, then the hive raises the scaffolds the honey covers.
    if (table !== null) {
      const before = walls;
      walls = laid(walls, laying, cells, counted, perLayer);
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
        // Too little wax: hers again at part of its full hold, its walls gone and half its levels, and a building on it stops.
        writeBack(cells, worked);
        ({ walls, levels, buildingsLost } = takenBack(shell, cells, key, table.back, { walls, levels, buildingsLost }, buildings));
        lost = played;
        cellsLost++;
        changes.push({ step: played, won: false, cell: key });
        survey();
      }
    }
  }
  writeBack(cells, worked);
  // A beeline done takes an aim of `beeline` back to the aim it was drawn over (`unlined`), which acted from the second its last cell was taken.
  const newOrders = beeline === orders.beeline ? orders : unlined(orders);
  const out: GameState = {
    ...state,
    ladder,
    jelly,
    honey,
    orders: newOrders,
    levels,
    map: { ...state.map, cells },
    woken,
    walls,
    husks,
    hive: { brood, ...classes, carry, played, gained, lost, cellsTaken, cellsLost, fellAt, changes: changes.length === state.hive.changes.length ? state.hive.changes : changes.slice(-CHANGES_KEPT), buildingsLost, tally: { ...t }, reliquaries: taking },
  };
  return rest === null ? out : afterFall({ ...out, ...defeat(out) }, rest, playMs);
}
