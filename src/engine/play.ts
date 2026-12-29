/**
 * Where the hive plays itself out: every second of credited focus and of a breather passes through
 * `play`, and held away time only once the honesty report credits it; tending and a paused session
 * play nothing (engine.ts). The simulation (spec 09, Each second) advances in whole one-second
 * steps, all from the bees the second began with: honey, hatching and training; the cells built
 * up; wax laid, as far as the honey covers it; strike and magic, take and recover; pollen brought
 * and won (`pollen.ts`); the shell's surges and husks flown (`husks.ts`, on a shell that sends
 * them); and the Hero's abilities run down (`hero-rules.ts`). What a building gives its caste is
 * its lever's (`levers.ts`), and nothing about a building changes in here but whether the ground
 * under it is held. The step the shell's heart is taken records the defeat and pays its bounty
 * (`defeat`); the rest of the time plays on (`afterFall`), the shell's surges stopped. Taking a
 * reliquary pays (`takeReliquaries`), and taking a fallen shell's last cell completes it (`complete`). Pure.
 */
import { add, D, max, sub, ZERO } from './num';
import { calledFrom, harvestOrder, harvestRate, hatchRate, magicPerMelissa, strikePerSoldier } from './hive';
import { practiceOf, workings, type Workings } from './levers';
import { castesOf, spareWorkers, trainedOn, wholeBees, type Classes } from './training';
import { builderPosts, builtUp, priorityCells, type BuilderPost } from './builders';
import { countedOn, type Counted } from './cell-levels';
import { counting } from './tally';
import { frontOf } from './front';
import { pastFront, sentOver, sighted, type Arms, type Sighted, type StrikeInput, type StrikePlan } from './strike';
import { heartOf, type Cell } from './map';
import { shellOf } from './shells';
import { scattered } from './beeline';
import { complete, defeat, pastTheGate } from './ladder';
import { reliquariesOf, takeReliquaries } from './reliquaries';
import { afterFall } from './after-fall';
import { changedOver } from './second-hive';
import { achievementFactor } from './achievements';
import { harvesting, huskPace } from './rates';
import { broughtBy, dancedOn, flowersOn, gatheringOn, lumpOf, pollenOf, scoutsFor, withMore, type Flower } from './pollen';
import { regnumReach } from './regnum';
import { unrestOf, byWaxIn, flown, huskTakes, laid, layingOn, frontWork, pastThorns, surgesOf, stands, struckable, takenWax, waxOn, waxPrice } from './husks';
import { TUNING } from './tuning';
import { boundQueen } from './vows';
import { TRAINED, unlined, type GameState } from './state';
import { CHANGES_KEPT, type ByCaste, type HandChange } from './hive-state';
import { shellCells, writeBack, type ShellCell } from './shell-cells';
import { takenBack } from './taken-back';
import { answered } from './answered';
import { sendersOf, thinnedBy, wallsHeld, wokenOn, type Sender } from './demon-rules';
import { footed, laidFaster, movedUp, stoodIn, type Stood } from './work-rules';
import { actedOn, actingOf, cooled, heals, isActing, keptWith, lulled, tookGround } from './hero-rules';

const STEP_MS = 1000;

/** How far the hive is into its next step, 0 to just under 1: the play carried toward it. It follows the breather's rate and holds while nothing plays. */
export const stepShare = (state: GameState): number => Math.max(0, Math.min(1, state.hive.carry / STEP_MS));

/**
 * The hive played for `seconds` of simulated time: as many whole one-second
 * steps as it and the carried remainder make, the rest carried. Time is
 * counted in whole milliseconds, so many small advances equal one large one.
 * The step the shell's heart is taken records the defeat and pays the
 * bounty; the time after it plays on (`afterFall`), on the shell or by
 * the hive at rest.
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
  const { orders, buildings } = state;
  let { beeline } = orders;
  // What practice gives the buildings changes only between plays (`creditAndPlay`).
  const practice = practiceOf(state);
  // The shell's surges (spec 09, Push back): none on a shell that sends none, and with them no wax; none once the shell's heart is gone (spec 06, Between shells: Completion).
  const surges = surgesOf(state);
  // The shell's reliquaries (spec 06, Between shells), and the royal jelly and ladder a reliquary or its completion changes as the play goes.
  const relics = reliquariesOf(shell, state.map);
  let taking = state.hive.reliquaries;
  let { ladder, jelly } = state;
  const harvest = harvesting(state);
  const hatching = achievementFactor(state, 'hatching');
  const expansion = achievementFactor(state, 'expansion');
  const pace = huskPace(state);
  // Regnum's cells are ground the hive began on, so the shell's unrest counts from them.
  const began = regnumReach(shell, state.regnum);
  let { brood, played, gained, lost, cellsTaken, cellsLost, fellAt } = state.hive;
  let classes: Classes = { trained: state.hive.trained, training: state.hive.training, queue: orders.queue };
  // The cells that changed hands, each with the step it happened at: kept for the session's line.
  const changes: HandChange[] = [...state.hive.changes];
  // The Works, and those standing, are read again with the ground and as one is finished.
  let { honey, levels, groundworks } = state;
  // The Hero, and what it does to a second: read again as an ability ends, and as a Quarry moves (spec 09, Heroes).
  let { hero } = state;
  let acting = actingOf(shell, hero, state.abilities);
  let stood: Stood = stoodIn(groundworks, acting);
  // The milliseconds left to play after the step the shell's heart, or its last cell, is taken in, or null while it stands.
  let rest: number | null = null;
  // Whether what ended the play was the shell's last cell, its heart taken before.
  let whole = false;
  // What the hive does by itself, counted for the return report (`tally.ts`).
  const t = counting(state.hive.tally);
  // The demons the attempt has woken: once woken, awake for the rest of it (spec 02, Demons).
  let woken = wokenOn(shell, cells, state.woken);
  // The Queen powers as the vows leave them, and each building as it works on the ground now.
  const queen = boundQueen(state.queen, state.vows);
  const read = (): Workings => workings({ shell, cells, levels, woken }, buildings, practice, queen, acting);
  let works = read();
  let { wax, husks } = state;
  // The shell's push back, kept with the ground: its unrest, the wax a husk takes at it, the cells Vinea thins, the hive's cells a husk may strike, and its demons sending husks of their own.
  let [unrest, takes] = [0, 0];
  let edge: string[] = [];
  let thinned: ReadonlySet<string> = new Set();
  let senders: Sender[] = [];
  const most = (key: string): number => wallsHeld(thinned, key, acting.wax.walls, acting.thick.holds) * takes;
  // The chandlers at work, and the wax each lays a second on a cell at level 0.
  const votum = achievementFactor(state, 'wax');
  let chandlers = 0;
  // What holds until a cell's level rises: what each cell counts as, and the harvest order.
  let counted: Counted = countedOn(shell, cells, levels);
  let order = harvestOrder(shell, cells, harvest, counted, state.combs, woken, stood, acting);
  // What holds until ground changes hands: the front, the cells worked, and the cells of the builders' priority.
  let front: string[] = [];
  let worked: ShellCell[] = [];
  let [posts, first]: [BuilderPost[], ReadonlySet<string>] = [[], new Set()];
  // The shell's pollen, the cells of it scouts reach, what they bring a second, and the cells their Waggle dance has the arms work harder on (`pollen.ts`).
  const pollen = pollenOf(shell, state.map);
  let flowers: readonly Flower[] = [];
  let [hatch, brought, danced]: [number, number, ReadonlySet<string>] = [0, 0, new Set()];
  // The cells worked by key, and the front's cells worn open before the hive touched them, kept with the ground; the two arms' plan, kept until the ground, an arm or an open cell changes.
  let onKey = new Map<string, ShellCell>();
  let open: string[] = [];
  // The cells the orders stop short of: those that would raise unrest past the limit set (#563, #580).
  let barred: ReadonlySet<string> = new Set();
  let plan: StrikePlan | null = null;
  let planned: Arms = { soldiers: -1, melissae: -1 };
  // What the arms read but the bees of each, kept until the ground or a level changes.
  let sight: { input: StrikeInput; order: Sighted } | null = null;
  const aimed = (arms: Arms): StrikePlan => {
    if (sight === null) {
      const input: StrikeInput = {
        counted,
        stood,
        aim: orders.aim,
        barred,
        beeline: scattered(state) ? null : (beeline?.cells ?? null),
        each: strikePerSoldier(state, works) * acting.strike,
        magic: magicPerMelissa(works),
        recovery: (k) => onKey.get(k)!.recovery,
        hold: (k) => onKey.get(k)!.hold,
        acting,
        danced,
      };
      sight = { input, order: sighted(shell, cells, input) };
    }
    return sentOver(sight.order, arms, sight.input);
  };
  // The workers a Call to arms has taken from the honey, and the arms with those of them at the front.
  let called = 0;
  const muster = (n: number): void => {
    called = n;
    const arms = { soldiers: classes.trained.soldiers + (acting.crowd === 'strike' ? n : 0), melissae: classes.trained.melissae };
    if (planned.soldiers !== arms.soldiers || planned.melissae !== arms.melissae) plan = null;
    planned = arms;
  };
  // What the castes do, read again when a bee is trained or a building changes how it works.
  const cast = (): void => {
    const at = classes.trained;
    hatch = hatchRate(at.nurses * works.nursery.each, queen, state.vows, hatching) * acting.hatch;
    posts = builderPosts(shell, cells, levels, first, at.builders, works.lodge.each, groundworks);
    muster(called);
    chandlers = at.chandlers;
    const gathering = gatheringOn(flowers, at.scouts, works['dance floor'].each);
    brought = broughtBy(gathering);
    const on = dancedOn(acting, gathering);
    if (on.size !== danced.size) [sight, plan] = [null, null];
    danced = on;
  };
  // What a cell's level changes: how the buildings work, the harvest, and where the builders go.
  const relevel = (): void => {
    works = read();
    counted = countedOn(shell, cells, levels);
    order = harvestOrder(shell, cells, harvest, counted, state.combs, woken, stood, acting);
    plan = null;
    sight = null;
    workers = -1;
    cast();
  };
  const opened = (): void => {
    open = front.filter((key) => onKey.get(key)!.hold <= 0 && !barred.has(key));
  };
  const survey = (): void => {
    woken = wokenOn(shell, cells, woken);
    stood = stoodIn(groundworks, acting);
    front = frontOf(shell, cells);
    flowers = flowersOn(shell, cells, pollen);
    worked = shellCells(shell, cells, [...front, ...pastFront(shell, cells, front, magicPerMelissa(read()) > 0, stood)], state.vows, expansion, (key) => heals(acting, key));
    first = priorityCells(shell, cells, orders.priority);
    onKey = new Map(worked.map((c) => [c.key, c]));
    if (orders.limit !== null && surges !== null) barred = pastThorns(shell, cells, state.vows, began, orders.limit, worked.map((c) => c.key));
    opened();
    relevel();
    if (surges === null) return;
    unrest = unrestOf(shell, cells, state.vows, began);
    takes = huskTakes(surges, unrest, acting.thick.takes);
    edge = struckable(shell, cells);
    thinned = thinnedBy(shell, cells);
    senders = sendersOf(shell, cells, woken);
  };
  let workers = -1;
  let rate = D(0);
  survey();
  for (let i = 0; i < steps; i++) {
    played++;
    // The bees the second began with do its work. A strike planned on the ground it began with too.
    const bees = castesOf({ brood, trained: classes.trained });
    if (acting.crowd !== null) muster(calledFrom(order, bees.workers));
    plan ??= aimed(planned);
    const struck = plan;
    const laying = surges === null ? [] : layingOn(shell, edge, wax, chandlers + (acting.crowd === 'wax' ? called : 0), { takes, most, counted, faster: (key) => laidFaster(stood, key) * acting.wax.faster, each: works.chandlery.each * votum });
    const price = acting.wax.free ? 0 : waxPrice(unrest);
    // 1. Workers make honey; bees hatch, each a worker; buildings train.
    if (bees.workers !== workers) {
      workers = bees.workers;
      rate = D(harvestRate(order, workers - (acting.crowd === null ? 0 : called), works.heart.each));
    }
    honey = add(honey, rate);
    t.made = add(t.made, rate);
    t.pollen = withMore(t.pollen, brought);
    brood += hatch;
    t.hatched += wholeBees(brood) - bees.total;
    const now = trainedOn(classes, spareWorkers(bees.total, bees.workers, acting.stay), { orders, works, work: { ...frontWork(edge, front, bees.total), scouts: scoutsFor(flowers) } });
    const joined = now.trained !== classes.trained && TRAINED.some((c) => now.trained[c] !== classes.trained[c]);
    if (joined) t.trained = Object.fromEntries(TRAINED.map((c) => [c, t.trained[c] + now.trained[c] - classes.trained[c]])) as unknown as ByCaste;
    // 2. Builders raise cells, and build Works.
    const up = builtUp(levels, posts, groundworks);
    ({ levels, groundworks } = up);
    t.levels += up.risen;
    t.works += up.finished;
    classes = now;
    if (up.finished > 0) {
      // A Work may reach new ground: all of it is read again.
      writeBack(cells, worked);
      survey();
    } else if (up.risen > 0) relevel();
    else if (joined) cast();
    // 3. Chandlers lay wax, as far as the honey covers it.
    if (laying.length > 0) {
      const done = laid(wax, laying, price, honey);
      wax = done.wax;
      honey = max(ZERO, sub(honey, done.cost));
      t.waxLaid += done.laid;
      t.waxHoney = add(t.waxHoney, done.cost);
    }
    // 4. Strike across the edges and magic within two cells of the hive's ground, and take what is worn to nothing beside the hive's ground; the rest of the shell's cells recover, but for one worn open.
    const taken = new Set(open);
    for (const { key, strike, magic } of struck.front) {
      if (strike + magic === 0) continue;
      const c = onKey.get(key)!;
      c.hold -= strike + magic;
      if (c.hold <= 0) taken.add(key);
    }
    for (const { key, strike, magic } of struck.deep) {
      if (strike + magic === 0) continue;
      const c = onKey.get(key)!;
      c.hold = Math.max(0, c.hold - strike - magic);
      if (c.hold === 0) plan = null;
    }
    if (taken.size > 0) {
      writeBack(cells, worked);
      // A cell taken keeps the level it had, if the hive held it before (`levels` is kept beside the map).
      for (const key of taken) cells[key] = { ...cells[key]!, side: 'hive', hold: D(TUNING.holds.hive) };
      for (const key of taken) changes.push({ step: played, won: true, cell: key });
      if (acting.moving !== null) {
        const up = movedUp(shell, cells, taken, acting.moving.leaves, groundworks);
        ({ groundworks } = up);
        hero = keptWith(hero, up.moves);
        if (acting.moving.leaves) t.works += up.moves.size;
      }
      if (acting.footings !== null) {
        const had = groundworks;
        ({ levels, groundworks } = footed(shell, cells, taken, acting.footings.work, { levels, groundworks }));
        if (acting.footings.work) t.works += [...taken].filter((key) => had[key] === undefined).length;
      }
      // Each starts with a wall as the shell's unrest now stands (spec 09, Push back), or a Footings' two.
      if (surges !== null) {
        const now = huskTakes(surges, unrestOf(shell, cells, state.vows, began), acting.thick.takes);
        for (const key of taken) wax = { ...wax, [key]: takenWax(now, wallsHeld(thinned, key), acting.footings?.walls) };
      }
      // The beeline is done when its last cell is taken (spec 04, The beeline).
      if (beeline !== null && taken.has(beeline.cells.at(-1)!)) beeline = null;
      // A Warrior's cooldowns are cut, and a Quarry taken is over or moves on.
      hero = tookGround(shell, cells, hero, taken);
      acting = actingOf(shell, hero, state.abilities);
      gained = played;
      cellsTaken += taken.size;
      t.pollen = withMore(t.pollen, lumpOf(pollen, taken, acting.baskets));
      // A reliquary pays once an attempt: royal jelly on its first take ever, a cache of honey after.
      const relic = takeReliquaries(shell, relics, taken, taking, ladder);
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
      // The shell's last cell taken, its heart gone: its completion (spec 06, Between shells).
      if (cells[heart]!.side === 'hive' && !pastTheGate(state) && !Object.values(cells).some((c) => c.side === 'shell')) {
        const done = complete({ ...state, ladder, jelly });
        ({ ladder, jelly } = done);
        t.completionJelly += done.paid;
        // The hive at rest may take over: the time left is played from here.
        if (state.second?.hive) {
          whole = true;
          carry = 0;
          rest = total - (i + 1) * STEP_MS;
          break;
        }
      }
      survey();
    }
    for (const c of worked) if (c.hold < c.full && c.hold > 0) c.hold = Math.min(c.full, c.hold + c.recovery);
    // 5. The shell's surge, sent when due, each husk at a cell of its own, and its demons' husks; each that arrives strikes the cell it flew at once.
    if (surges !== null) {
      const flight = flown(shell, husks, { surges, unrest, front: () => byWaxIn(shell, edge, wax), pace, senders, still: acting.still });
      husks = flight.husks;
      const died: string[] = [];
      if (flight.surged) t.surges++;
      for (const { target: key } of flight.arriving) {
        // A husk that finds its cell taken back, or no longer of the front, strikes nothing.
        if (!edge.includes(key)) continue;
        t.husksCame++;
        // Under a Sanctuary it dies there, and takes no wax.
        const safe = acting.sanctuary.has(key);
        if (safe || stands(waxOn(wax, key), takes)) {
          if (!safe) wax = { ...wax, [key]: Math.max(0, waxOn(wax, key) - takes) };
          t.husksDied++;
          died.push(key);
          continue;
        }
        t.lostTo = { ...t.lostTo, [key]: (t.lostTo[key] ?? 0) + 1 };
        // Too little wax: the shell's again at part of its full hold, its wax gone and half its levels.
        writeBack(cells, worked);
        ({ wax, levels, groundworks } = takenBack(shell, cells, key, surges.back, { wax, levels, groundworks }));
        lost = played;
        cellsLost++;
        changes.push({ step: played, won: false, cell: key });
        survey();
      }
      // What those that died on wax cost the shell, under a Riposte or Burning wax: a cell it wears open is taken in the next second.
      if (answered(shell, onKey, struck, acting, died)) {
        hero = cooled(hero, 60 * died.length * (acting.riposte?.cools ?? 0));
        opened();
        plan = null;
      }
    }
    // 6. The Hero's abilities act a second less; as one ends, all is read again without it.
    if (hero !== null && Object.values(hero.uses).some(isActing)) {
      const { hero: after, ended } = actedOn(hero);
      hero = after;
      if (ended.length > 0) {
        acting = actingOf(shell, hero, state.abilities);
        writeBack(cells, worked);
        if (ended.includes('lullaby')) Object.assign(cells, lulled(shell, cells, hero));
        survey();
      }
    }
  }
  writeBack(cells, worked);
  // A beeline done takes an aim of `beeline` back to the aim it was drawn over (`unlined`), which acted from the second its last cell was taken.
  const { queue, ...castes } = classes;
  const lined = beeline === orders.beeline ? orders : unlined(orders);
  const newOrders = queue === orders.queue ? lined : { ...lined, queue };
  const out: GameState = {
    ...state,
    ladder,
    jelly,
    honey,
    pollen: withMore(state.pollen, sub(t.pollen, state.hive.tally.pollen).toNumber()),
    orders: newOrders,
    levels,
    groundworks,
    hero,
    map: { ...state.map, cells },
    woken,
    wax,
    husks,
    hive: { brood, ...castes, carry, played, gained, lost, cellsTaken, cellsLost, fellAt, changes: changes.length === state.hive.changes.length ? state.hive.changes : changes.slice(-CHANGES_KEPT), tally: { ...t }, reliquaries: taking },
  };
  if (whole) return playMs(changedOver(out, 'last'), rest!);
  return rest === null ? out : afterFall({ ...out, ...defeat(out) }, rest, playMs);
}
