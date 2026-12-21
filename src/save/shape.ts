/**
 * The shape check a loaded save must pass: the state against a fresh
 * `initialState()` on the shell it attempts (so every cell of that shell's map is present: her
 * formation's, or for an attempt saved before #304 her rectangle's, `groundOf`), the habits,
 * history, plan and deeds on their own, since a fresh game has none to
 * compare against, each map cell's side and yield, the hive's life, the
 * return report's start, the Grimoire and strength, which a type alone does
 * not check.
 */
import { BUILDING_KINDS, CONCEPTS, TUNING, FLAGGED, groundOf, HEART, initialState, isPlanet, KEPT, PLANETS, talismansInHand, layOut, shellById, isShare, isSheet, isShellId, isVowId, MOST_LEVELS, NO_TALLY, AIMS, QUEEN_POWERS, STRENGTH_KINDS, TOP_LEVEL, topLevel, propolisOf, type BuildingKind, type GameState } from '../engine/engine';
import { isNum } from '../engine/num';

export type Plain = Record<string, unknown>;
export const isPlain = (x: unknown): x is Plain => x !== null && typeof x === 'object' && !Array.isArray(x);

/** `grimoire` with its entry `from` renamed `to` in the lists it read and flagged (those it has), each kept in its place: how a save migration renames a Grimoire entry. Anything else is passed on for the shape check. */
export function renamedEntry(grimoire: unknown, from: string, to: string): unknown {
  if (!isPlain(grimoire)) return grimoire;
  const renamed = (list: unknown): unknown => (Array.isArray(list) ? list.map((c: unknown) => (c === from ? to : c)) : list);
  return { ...grimoire, ...('seen' in grimoire ? { seen: renamed(grimoire.seen) } : {}), ...('flagged' in grimoire ? { flagged: renamed(grimoire.flagged) } : {}) };
}

/**
 * Whether `value` has the shape of `template`: every field the template has is
 * present, a `Num` where the template holds a `Num`, an object where it holds
 * an object, and the same primitive type where it holds a non-null primitive.
 * Checked against `initialState()`, so new fields need no save code.
 */
function fits(value: unknown, template: unknown): boolean {
  if (template === null || template === undefined) return true;
  if (isNum(template)) return isNum(value);
  if (Array.isArray(template)) return Array.isArray(value);
  if (isPlain(template)) {
    return isPlain(value) && Object.keys(template).every((k) => k in value && fits(value[k], template[k]));
  }
  return typeof value === typeof template;
}

/** Whether `x` is a non-negative whole number. */
const isCount = (x: unknown): boolean => typeof x === 'number' && Number.isInteger(x) && x >= 0;

/** Whether `x` is a list of strings. */
const isStrings = (x: unknown): boolean => Array.isArray(x) && x.every((s) => typeof s === 'string');

/** Whether `x` is vows at their levels: each key a vow, each level whole, from 1 to `vows.levels` (spec 06, Vows in levels). */
const isVows = (x: unknown): boolean =>
  isPlain(x) && Object.entries(x).every(([v, n]) => isVowId(v) && typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= TUNING.vows.levels);

/** Whether `history` is a list of entries: a focus session's (`at`, `habit`, `credited`, and `start` and `planet` when kept) or a breather's (`at`, `seconds`). */
export const historyFits = (history: unknown): boolean =>
  Array.isArray(history) &&
  history.every((e) => {
    if (!isPlain(e) || typeof e.at !== 'number') return false;
    if (e.kind === 'session') {
      return (
        (e.habit === null || typeof e.habit === 'string') &&
        typeof e.credited === 'number' &&
        (e.start === undefined || typeof e.start === 'number') &&
        (e.planet === undefined || isPlanet(e.planet))
      );
    }
    return e.kind === 'breather' && typeof e.seconds === 'number';
  });

/** Whether `habits` is a list of habits: each an id, a name, a planet, and archived true or false. */
export const habitsFit = (habits: unknown): boolean =>
  Array.isArray(habits) &&
  habits.every((h) => isPlain(h) && typeof h.id === 'string' && typeof h.name === 'string' && isPlanet(h.planet) && typeof h.archived === 'boolean');

/** Whether `plan` is a plan: its habit null or an id, its length null, `untimed` or a number. */
const planFits = (plan: unknown): boolean =>
  isPlain(plan) &&
  (plan.habit === null || typeof plan.habit === 'string') &&
  (plan.length === null || plan.length === 'untimed' || typeof plan.length === 'number');

/** Whether `deeds` is null, or the deeds of a save of the game as built. */
export const deedsFit = (deeds: unknown): boolean =>
  deeds === null ||
  (isPlain(deeds) &&
    isCount(deeds.swarms) &&
    typeof deeds.abyssCrossed === 'boolean' &&
    isCount(deeds.stonesMade) &&
    Array.isArray(deeds.unsealed) &&
    deeds.unsealed.every(isPlanet) &&
    isStrings(deeds.vowsFulfilled) &&
    isStrings(deeds.shellsFallen));

/** Whether `map` is a map: a seed, and every cell a side, a `Num` hold and a yield of 1, 4 or 8. */
const mapFits = (map: unknown): boolean =>
  isPlain(map) &&
  typeof map.seed === 'number' &&
  Number.isInteger(map.seed) &&
  map.seed >= 0 &&
  isPlain(map.cells) &&
  Object.values(map.cells).every((c) => isPlain(c) && (c.side === 'hive' || c.side === 'shell') && isNum(c.hold) && (c.yield === 1 || c.yield === 4 || c.yield === 8));

/** Whether `x` is a step at which ground changed hands, no later than `played`, or null for never. */
const isStepOrNever = (x: unknown, played: number): boolean => x === null || (isCount(x) && (x as number) <= played);

/**
 * Whether `hive` is the hive's life: a finite brood of at least 0, a whole
 * count of milliseconds carried, under a second, a whole count of steps
 * played, and the steps at which ground was last gained and lost.
 */
const hiveFits = (hive: unknown): boolean =>
  isPlain(hive) &&
  typeof hive.brood === 'number' &&
  Number.isFinite(hive.brood) &&
  hive.brood >= 0 &&
  isCount(hive.builders) &&
  isCount(hive.nurses) &&
  isCount(hive.champions) &&
  typeof hive.raising === 'boolean' &&
  // The brood grows by sums of hatches, so its whole bees may fall short of the kept castes' by float error.
  (hive.builders as number) + (hive.nurses as number) + (hive.champions as number) <= hive.brood + 1e-6 &&
  isCount(hive.carry) &&
  (hive.carry as number) < 1000 &&
  isCount(hive.played) &&
  isStepOrNever(hive.gained, hive.played as number) &&
  isStepOrNever(hive.lost, hive.played as number) &&
  isCount(hive.cellsTaken) &&
  isCount(hive.cellsLost) &&
  isStepOrNever(hive.fellAt, hive.played as number) &&
  Array.isArray(hive.changes) &&
  hive.changes.every((c: unknown) => isPlain(c) && isCount(c.step) && (c.step as number) <= (hive.played as number) && typeof c.won === 'boolean' && (c.cell === undefined || typeof c.cell === 'string')) &&
  byKindFits(hive.deployed) &&
  byKindFits(hive.buildingsLost) &&
  tallyFits(hive.tally) &&
  Array.isArray(hive.reliquaries) &&
  hive.reliquaries.every(isCount) &&
  isCount(hive.sworn) &&
  (hive.sworn as number) <= hive.brood + 1e-6;

/** Whether `tally` is the hive's tally (#348): honey `Num`s, whole counts, wax laid a finite amount, building levels by kind and the cells lost by key, each a count. */
const tallyFits = (tally: unknown): boolean =>
  isPlain(tally) &&
  fits(tally, NO_TALLY) &&
  ['hatched', 'nursesHatched', 'buildersHatched', 'levels', 'waited', 'scaffolds', 'wallsEmptied', 'husksCame', 'husksDied', 'trained', 'trainedByHive', 'harried', 'reliquaries', 'reliquaryJelly', 'completionJelly'].every((k) => isCount(tally[k])) &&
  Number.isFinite(tally.waxLaid) &&
  (tally.waxLaid as number) >= 0 &&
  byKindFits(tally.builtUp) &&
  isPlain(tally.lostTo) &&
  Object.values(tally.lostTo).every(isCount);

/** Whether `from` is the hive as a return report's start kept it: whole counts, deposits by yield, and honey and royal jelly `Num`s. */
const startFits = (from: unknown): boolean =>
  isPlain(from) &&
  ['ground', 'cellsTaken', 'cellsLost', 'bees', 'toHeart', 'played'].every((k) => isCount(from[k])) &&
  isPlain(from.deposits) &&
  isCount(from.deposits['4']) &&
  isCount(from.deposits['8']) &&
  isNum(from.honey) &&
  isNum(from.jelly) &&
  byKindFits(from.deployed) &&
  byKindFits(from.buildingsLost) &&
  tallyFits(from.tally);

/** Whether `report` is null or a report whose start, when kept, fits (`startFits`). */
const reportFits = (report: unknown): boolean => report === null || (isPlain(report) && (report.from === undefined || startFits(report.from)));

/** Whether `grimoire` is the Grimoire's record: entries read, each a concept, and flags, each a flagged concept. */
const grimoireFits = (grimoire: unknown): boolean =>
  isPlain(grimoire) &&
  Array.isArray(grimoire.seen) &&
  grimoire.seen.every((c) => (CONCEPTS as readonly unknown[]).includes(c)) &&
  Array.isArray(grimoire.flagged) &&
  grimoire.flagged.every((c) => (FLAGGED as readonly unknown[]).includes(c));

/** Whether `beeline` is a beeline: cells of `cells`, at least one and none twice, and the aim it was drawn over, never itself. Whose cells they are now is play's: a cell taken behind it stays on it. */
const beelineFits = (beeline: unknown, cells: Readonly<Record<string, unknown>>): boolean =>
  isPlain(beeline) &&
  Array.isArray(beeline.cells) &&
  beeline.cells.length > 0 &&
  new Set(beeline.cells).size === beeline.cells.length &&
  beeline.cells.every((k) => typeof k === 'string' && Object.hasOwn(cells, k)) &&
  beeline.was !== 'beeline' &&
  (AIMS as readonly unknown[]).includes(beeline.was);

/** Whether `x` is what a kept caste wants: all its room, or a whole number. */
const isWant = (x: unknown): boolean => x === 'all' || isCount(x);

/** Whether `orders` are the orders: the soldiers' share in its steps, no more soldiers than the front can use or not, what each kept caste wants and which is first, an aim, a beeline (`beelineFits`) or none, the build-up order's entries each a cell `buildings` stand on, and the training on or off. */
const ordersFit = (orders: unknown, cells: Readonly<Record<string, unknown>>, buildings: unknown): boolean =>
  isPlain(orders) &&
  isPlain(buildings) &&
  Array.isArray(orders.buildUp) &&
  orders.buildUp.every((k) => typeof k === 'string' && buildings[k] !== undefined) &&
  typeof orders.train === 'boolean' &&
  typeof orders.soldiers === 'number' &&
  isShare(orders.soldiers) &&
  typeof orders.onlyUsable === 'boolean' &&
  KEPT.every((c) => isWant(orders[c])) &&
  (KEPT as readonly unknown[]).includes(orders.first) &&
  (AIMS as readonly unknown[]).includes(orders.aim) &&
  (orders.beeline === null || beelineFits(orders.beeline, cells)) &&
  isWant(orders.keep);

/** Whether `walls` are each a held cell of `cells` with wax from 0 to what its scaffolds hold and a whole count of scaffolds. */
const wallsFit = (walls: unknown, cells: Readonly<Record<string, unknown>>): boolean =>
  isPlain(walls) &&
  Object.entries(walls).every(([key, w]) => {
    const cell = cells[key];
    return isPlain(cell) && cell.side === 'hive' && isPlain(w) && isCount(w.scaffolds) && typeof w.wax === 'number' && w.wax >= 0 && w.wax <= (w.scaffolds as number) * TUNING.wax.wall + 1e-6;
  });

/** Whether `husks` are her husks: the seconds to the next, each in flight a cell of `cells` with whole seconds left (from a cell of `cells`, a demon's, if from any), and each demon's seconds to its next, by a cell of `cells`. */
const husksFit = (husks: unknown, cells: Readonly<Record<string, unknown>>): boolean =>
  isPlain(husks) &&
  typeof husks.next === 'number' &&
  Number.isFinite(husks.next) &&
  Array.isArray(husks.flying) &&
  husks.flying.every((h) => isPlain(h) && typeof h.target === 'string' && Object.hasOwn(cells, h.target) && isCount(h.left) && (h.from === undefined || (typeof h.from === 'string' && Object.hasOwn(cells, h.from)))) &&
  isPlain(husks.demons) &&
  Object.entries(husks.demons).every(([k, n]) => Object.hasOwn(cells, k) && typeof n === 'number' && Number.isFinite(n));

/** Whether `levels` are each a cell of `cells` at a whole level up to the top, with the work done toward its next. */
const levelsFit = (levels: unknown, cells: Readonly<Record<string, unknown>>): boolean =>
  isPlain(levels) &&
  Object.entries(levels).every(([key, l]) => isPlain(cells[key]) && isPlain(l) && isCount(l.level) && (l.level as number) <= TOP_LEVEL && typeof l.work === 'number' && l.work >= 0);

/** Whether `levels` are each a building's or site's cell among `taken`, at a whole level from 1 up to its kind's top, with the work done toward its next. */
const buildingLevelsFit = (levels: unknown, taken: Readonly<Record<string, unknown>>): boolean =>
  isPlain(levels) &&
  Object.entries(levels).every(
    ([key, l]) => isKind(taken[key]) && isPlain(l) && isCount(l.level) && (l.level as number) >= 1 && (l.level as number) <= topLevel(taken[key] as BuildingKind) && typeof l.work === 'number' && l.work >= 0,
  );

/** Whether `held` is the propolis each of `taken`'s buildings and sites was placed for: a whole count, at least its kind's (spec 04, Late buildings). */
const propolisHeldFit = (held: unknown, taken: Readonly<Record<string, unknown>>): boolean =>
  isPlain(held) && Object.entries(held).every(([key, n]) => isKind(taken[key]) && isCount(n) && (n as number) >= propolisOf(taken[key] as BuildingKind));

/** Whether `x` is a building's kind. */
const isKind = (x: unknown): boolean => (BUILDING_KINDS as readonly unknown[]).includes(x);

/** Whether `counts` is a whole count for each kind. */
const byKindFits = (counts: unknown): boolean => isPlain(counts) && BUILDING_KINDS.every((k) => isCount(counts[k]));

/** Whether `buildings` stand each on a held cell of `cells` but the Heart, each of a kind. */
const buildingsFit = (buildings: unknown, cells: Readonly<Record<string, unknown>>): boolean =>
  isPlain(buildings) && Object.entries(buildings).every(([key, kind]) => key !== HEART && isPlain(cells[key]) && cells[key].side === 'hive' && isKind(kind));

/** Whether `sites` are each marked on a cell of `cells` but the Heart, each of a kind, none where `buildings` stand. A site may be on either side's ground. */
const sitesFit = (sites: unknown, buildings: unknown, cells: Readonly<Record<string, unknown>>): boolean =>
  isPlain(sites) && isPlain(buildings) && Object.entries(sites).every(([key, kind]) => key !== HEART && isPlain(cells[key]) && isKind(kind) && buildings[key] === undefined);

/** Whether `combs` are each on a cell of `cells` (on either side's ground: a cell lost keeps its comb; a cell no deposit since ♀'s 2-point talisman left it keeps one asleep, spec 07, #428) at a whole level (spec 04, Combs and propolis). */
const combsFit = (combs: unknown, cells: Readonly<Record<string, unknown>>): boolean => isPlain(combs) && Object.entries(combs).every(([key, level]) => isPlain(cells[key]) && isCount(level));

/** Whether `talismans` are each a talisman of 1, 2 or 3 points of a planet on a held cell of `cells`, no planet's past the points its level grants and none with two of 3 points (spec 07, Talismans, #428, #433). */
const talismansFit = (talismans: unknown, cells: Readonly<Record<string, unknown>>, planetTime: unknown): boolean =>
  Array.isArray(talismans) &&
  talismans.every((t) => isPlain(t) && isPlanet(t.planet) && [1, 2, 3].includes(t.points as number) && typeof t.cell === 'string' && isPlain(cells[t.cell]) && (cells[t.cell] as Plain).side === 'hive') &&
  isPlain(planetTime) &&
  PLANETS.every((p) => talismansInHand({ planetTime: planetTime as GameState['planetTime'], talismans: talismans as GameState['talismans'] }, p) >= 0 && talismans.filter((t) => t.planet === p && t.points === 3).length <= 1);

/** Whether `strength` is a whole level of each kind and a whole count of propolis bought. */
const strengthFits = (strength: unknown): boolean =>
  isPlain(strength) && isPlain(strength.levels) && STRENGTH_KINDS.every((k) => isCount((strength.levels as Plain)[k])) && isCount(strength.propolis);

/** Whether `defeat` is a shell of the ladder, the vows it fell under and the credited seconds by then. */
/** Somnium's pick: planets, each once (spec 06, The spheres' virtues). */
const somniumFits = (pick: unknown): boolean => Array.isArray(pick) && pick.every(isPlanet) && new Set(pick).size === pick.length;

/** Cells of the map, each once: Regnum's (spec 06, Virtues; held or lost since), and the demons woken (spec 02, Demons). */
const cellsFit = (cells: unknown, map: Readonly<Record<string, unknown>>): boolean => Array.isArray(cells) && cells.every((k) => typeof k === 'string' && Object.hasOwn(map, k)) && new Set(cells).size === cells.length;

const defeatFits = (defeat: unknown): boolean => isPlain(defeat) && isShellId(defeat.shell) && isVows(defeat.vows) && typeof defeat.credited === 'number' && defeat.credited >= 0;

/** Whether `scout` follows the highest open shell, is none, or names a shell of the ladder (spec 06, Scouting). */
const scoutFits = (scout: unknown): boolean => scout === 'highest' || scout === 'none' || isShellId(scout);

/** Whether `kit` is a list of building kinds (spec 06, The kit). */
const kitFits = (kit: unknown): boolean => Array.isArray(kit) && kit.every(isKind);

/** Whether `attuning` is each a habit of `habits` waiting for the swarm to move it to a planet (ADR 0028). */
const attuningFits = (attuning: unknown, habits: unknown): boolean =>
  isPlain(attuning) && Array.isArray(habits) && Object.entries(attuning).every(([id, p]) => isPlanet(p) && habits.some((h) => isPlain(h) && h.id === id));

/** Whether `half` is absent, or a session's first half on a shell that fell with another scouted: her id, her defeat's place among `defeats`, and the hive at its start and at the fall. */
const halfFits = (half: unknown, defeats: number): boolean =>
  half === undefined || (isPlain(half) && isShellId(half.shell) && isCount(half.defeat) && (half.defeat as number) < defeats && startFits(half.from) && startFits(half.to));

/** Whether `reliquaries` are each a shell's reliquaries taken, by place, none twice. */
const reliquariesFit = (reliquaries: unknown): boolean =>
  isPlain(reliquaries) && Object.entries(reliquaries).every(([id, taken]) => isShellId(id) && Array.isArray(taken) && taken.every(isCount) && new Set(taken).size === taken.length);

/** Whether `queen` holds each Queen power at a whole level, none past its last (`held`). */
const queenFits = (queen: unknown): boolean =>
  isPlain(queen) && QUEEN_POWERS.every((p) => isCount(queen[p]) && (queen[p] as number) <= (MOST_LEVELS[p] ?? Infinity));

/** Whether `ladder` names a shell of the ladder and lists its defeats, its completions and the reliquaries ever taken. */
const ladderFits = (ladder: unknown): boolean =>
  isPlain(ladder) && isShellId(ladder.shell) && Array.isArray(ladder.defeats) && ladder.defeats.every(defeatFits) && Array.isArray(ladder.completions) && ladder.completions.every(defeatFits) && reliquariesFit(ladder.reliquaries);

/** A fresh state on the shell `s` attempts, its map laid out on the ground `s`'s map was: her formation, or her rectangle for an attempt saved before #304 (`groundOf`). */
function templateOf(s: GameState): GameState {
  const fresh = initialState(0, s.ladder.shell);
  const cells = isPlain(s.map) && isPlain(s.map.cells) ? s.map.cells : {};
  // What a kept caste wants is a number or `all`, so `ordersFit` checks it, not the template.
  const orders = { ...fresh.orders, nurses: null, builders: null, keep: null } as unknown as GameState['orders'];
  // Walls are kept by cell, as levels are: `wallsFit` checks them.
  return { ...fresh, orders, walls: {}, map: layOut(0, groundOf(shellById(s.ladder.shell), cells)) };
}

/** Whether a decoded `state` has a game state's shape. */
export function isGameState(state: unknown): state is GameState {
  const s = state as GameState;
  return (
    isPlain(state) &&
    ladderFits(state.ladder) &&
    fits(state, templateOf(s)) &&
    scoutFits(s.scout) &&
    kitFits(s.kit) &&
    historyFits(s.history) &&
    habitsFit(s.habits) &&
    attuningFits(s.attuning, s.habits) &&
    isCount(s.habitCount) &&
    Array.isArray(s.heldSinceSwarm) &&
    s.heldSinceSwarm.every(isPlanet) &&
    somniumFits(s.somnium) &&
    cellsFit(s.regnum, s.map.cells) &&
    cellsFit(s.woken, s.map.cells) &&
    planFits(s.plan) &&
    deedsFit(s.deeds) &&
    mapFits(s.map) &&
    hiveFits(s.hive) &&
    reportFits(s.report) &&
    grimoireFits(s.grimoire) &&
    ordersFit(s.orders, s.map.cells, s.buildings) &&
    buildingsFit(s.buildings, s.map.cells) &&
    levelsFit(s.levels, s.map.cells) &&
    wallsFit(s.walls, s.map.cells) &&
    husksFit(s.husks, s.map.cells) &&
    sitesFit(s.sites, s.buildings, s.map.cells) &&
    combsFit(s.combs, s.map.cells) &&
    talismansFit(s.talismans, s.map.cells, s.planetTime) &&
    buildingLevelsFit(s.buildingLevels, { ...(s.sites as object), ...(s.buildings as object) }) &&
    propolisHeldFit(s.propolisHeld, { ...(s.sites as object), ...(s.buildings as object) }) &&
    (['unspent', 'spent', 'none'] as unknown[]).includes(s.temenos) &&
    isSheet(s.sheet) &&
    strengthFits(s.strength) &&
    queenFits(s.queen) &&
    isVows(s.vows) &&
    isVows(s.nextVows) &&
    (['owed', 'seen', 'never'] as unknown[]).includes(s.carried) &&
    (['owed', 'seen', 'never'] as unknown[]).includes(s.carriedDeeds) &&
    (['owed', 'seen', 'never'] as unknown[]).includes(s.beganAgain) &&
    (s.session.from === null || startFits(s.session.from)) &&
    halfFits(s.session.half, s.ladder.defeats.length) &&
    (s.report === null || halfFits(s.report.half, s.ladder.defeats.length))
  );
}
