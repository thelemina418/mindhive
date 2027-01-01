/**
 * The shape check a loaded save must pass: the state against a fresh
 * `initialState()` on the shell it attempts (so every cell of that shell's map is present: its
 * formation's, or for an attempt saved before #304 its rectangle's, `groundOf`), the habits,
 * history, plan and deeds on their own, since a fresh game has none to
 * compare against, each map cell's side and yield, the hive's life, the
 * return report's start, the Grimoire and the buildings, which a type alone does
 * not check.
 */
import { ABILITIES, AIMS, BUILDING_KINDS, CONCEPTS, FLAGGED, groundOf, HEART, HERO_ABILITIES, HERO_IDS, initialState, isPlanet, isSheet, isShellId, layOut, NO_QUEEN, NO_TALLY, playing, PRIORITIES, profileFits, RESEARCH, shellById, slotsFit, TRAINED, TUNING, VOW_LEVELS, wholeBees, WORK_KINDS, type GameState, type HeroId, type HeroSlot, type Power, type RestingHive } from '../engine/engine';
import { isNum, isNumbers } from '../engine/num';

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

/** Whether `x` is a level of the vow: whole, 0 for none to `VOW_LEVELS` (#623). */
const isVow = (x: unknown): boolean => isCount(x) && (x as number) <= VOW_LEVELS;

/** Whether `history` is a list of entries: a focus session's (`at`, `habit`, `planet`, `credited`, and `start` when kept) or a breather's (`at`, `seconds`). */
export const historyFits = (history: unknown): boolean =>
  Array.isArray(history) &&
  history.every((e) => {
    if (!isPlain(e) || typeof e.at !== 'number') return false;
    if (e.kind === 'session') {
      return (
        (e.habit === null || typeof e.habit === 'string') &&
        typeof e.credited === 'number' &&
        (e.start === undefined || typeof e.start === 'number') &&
        isPlanet(e.planet)
      );
    }
    return e.kind === 'breather' && typeof e.seconds === 'number';
  });

/** Whether `habits` is a list of habits: each an id, a name, a planet, and archived true or false. */
export const habitsFit = (habits: unknown): boolean =>
  Array.isArray(habits) &&
  habits.every((h) => isPlain(h) && typeof h.id === 'string' && typeof h.name === 'string' && isPlanet(h.planet) && typeof h.archived === 'boolean');

/** Whether `plan` is a plan: its planet null or one of the seven, its habit null or an id, its length null, `untimed` or a number. */
const planFits = (plan: unknown): boolean =>
  isPlain(plan) &&
  (plan.planet === null || isPlanet(plan.planet)) &&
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
  Object.values(map.cells).every((c) => isPlain(c) && (c.side === 'hive' || c.side === 'shell') && isNum(c.hold) && (c.yield === 1 || c.yield === 4 || c.yield === 8) && (c.asleep === undefined || c.asleep === true));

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
  byCasteFits(hive.trained) &&
  // No more bees trained than hatched.
  Object.values(hive.trained as object).reduce((n: number, x: number) => n + x, 0) <= wholeBees(hive.brood) &&
  isPlain(hive.training) &&
  TRAINED.every((c) => Number.isFinite((hive.training as Plain)[c]) && ((hive.training as Plain)[c] as number) >= 0) &&
  isCount(hive.carry) &&
  (hive.carry as number) < 1000 &&
  isCount(hive.played) &&
  isStepOrNever(hive.gained, hive.played as number) &&
  isStepOrNever(hive.lost, hive.played as number) &&
  isCount(hive.cellsTaken) &&
  isCount(hive.cellsLost) &&
  isStepOrNever(hive.fellAt, hive.played as number) &&
  changesFit(hive.changes, hive.played as number) &&
  tallyFits(hive.tally) &&
  Array.isArray(hive.reliquaries) &&
  hive.reliquaries.every(isCount);

/** Whether `returning` gives seconds to cells of the map. */
const returningFits = (returning: unknown, cells: object): boolean => isPlain(returning) && Object.entries(returning).every(([key, s]) => key in cells && Number.isFinite(s) && (s as number) > 0);

/** Whether `tally` is the hive's tally (#348): honey `Num`s, whole counts, wax laid a finite amount, bees trained by caste and the cells lost by key, each a count. */
const tallyFits = (tally: unknown): boolean =>
  isPlain(tally) &&
  fits(tally, NO_TALLY) &&
  ['hatched', 'levels', 'works', 'surges', 'husksCame', 'husksDied', 'reliquaries', 'reliquaryJelly', 'completionJelly'].every((k) => isCount(tally[k])) &&
  Number.isFinite(tally.waxLaid) &&
  (tally.waxLaid as number) >= 0 &&
  Array.isArray(tally.researched) &&
  tally.researched.every((id) => RESEARCH.includes(id)) &&
  byCasteFits(tally.trained) &&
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

/** Whether `x` is what is wanted of a caste: all there is room for, or a whole number. */
const isWant = (x: unknown): boolean => x === 'all' || isCount(x);

/** Whether `orders` are the orders: what is wanted of each caste, a training queue of castes, no longer than it may be, an aim, a beeline (`beelineFits`) or none, a limit on unrest (none, the thorns or a whole number), and the builders' priority. */
const ordersFit = (orders: unknown, cells: Readonly<Record<string, unknown>>): boolean =>
  isPlain(orders) &&
  isPlain(orders.wants) &&
  TRAINED.every((c) => isWant((orders.wants as Plain)[c])) &&
  Array.isArray(orders.queue) &&
  orders.queue.every((c) => (TRAINED as readonly unknown[]).includes(c)) &&
  orders.queue.length <= TUNING.levers.queue &&
  (AIMS as readonly unknown[]).includes(orders.aim) &&
  (orders.beeline === null || beelineFits(orders.beeline, cells)) &&
  (orders.limit === null || orders.limit === 'thorns' || isCount(orders.limit)) &&
  (PRIORITIES as readonly unknown[]).includes(orders.priority);

/** Whether `wax` is the wax on each held cell of `cells`, from 0. */
const waxFits = (wax: unknown, cells: Readonly<Record<string, unknown>>): boolean =>
  isPlain(wax) && Object.entries(wax).every(([key, n]) => isPlain(cells[key]) && (cells[key] as Plain).side === 'hive' && typeof n === 'number' && Number.isFinite(n) && n >= 0);

/** Whether `husks` are the shell's husks: the seconds to the next, each in flight a cell of `cells` with seconds left (part of one after a breather that slows its clock; from a cell of `cells`, a demon's, if from any), and each demon's seconds to its next, by a cell of `cells`. */
const husksFit = (husks: unknown, cells: Readonly<Record<string, unknown>>): boolean =>
  isPlain(husks) &&
  typeof husks.next === 'number' &&
  Number.isFinite(husks.next) &&
  Array.isArray(husks.flying) &&
  husks.flying.every((h) => isPlain(h) && typeof h.target === 'string' && Object.hasOwn(cells, h.target) && typeof h.left === 'number' && Number.isFinite(h.left) && h.left >= 0 && (h.from === undefined || (typeof h.from === 'string' && Object.hasOwn(cells, h.from)))) &&
  isPlain(husks.demons) &&
  Object.entries(husks.demons).every(([k, n]) => Object.hasOwn(cells, k) && typeof n === 'number' && Number.isFinite(n));

/** Whether `levels` are each a cell of `cells` at a whole level, with the work done toward its next. */
const levelsFit = (levels: unknown, cells: Readonly<Record<string, unknown>>): boolean =>
  isPlain(levels) &&
  Object.entries(levels).every(([key, l]) => isPlain(cells[key]) && isPlain(l) && isCount(l.level) && typeof l.work === 'number' && Number.isFinite(l.work) && l.work >= 0);

/** Whether `works` are the hive's Works (spec 09, Works): each on a held cell of `cells`, of a kind there is, the work done on it, and whether it stands. */
const worksFit = (works: unknown, cells: Readonly<Record<string, unknown>>): boolean =>
  isPlain(works) &&
  Object.entries(works).every(
    ([key, w]) => key !== HEART && isPlain(cells[key]) && (cells[key] as Plain).side === 'hive' && isPlain(w) && (WORK_KINDS as readonly unknown[]).includes(w.kind) && typeof w.work === 'number' && Number.isFinite(w.work) && w.work >= 0 && typeof w.stands === 'boolean' && (w.free === undefined || w.free === true),
  );

const isTime = (x: unknown): boolean => typeof x === 'number' && Number.isFinite(x) && x >= 0;

/** Whether `list` holds only `among`, none twice. */
const someOf = (list: unknown, among: readonly string[]): boolean => Array.isArray(list) && new Set(list).size === list.length && list.every((x) => among.includes(x as string));

/** Whether `upgrades` holds only upgrades of `hero`'s abilities, none twice. */
const upgradesFit = (upgrades: unknown, hero: HeroId): boolean =>
  Array.isArray(upgrades) && upgrades.every(isPlain) && someOf(upgrades.map((u) => `${String(u.ability)}:${String(u.form)}`), HERO_ABILITIES[hero].flatMap((a) => [`${a}:first`, `${a}:second`]));

/** Whether `heroes` holds the Heroes picked, a tree for each with its own abilities, and none planned or one with slots that make sense. */
const heroesFit = (heroes: unknown): boolean =>
  isPlain(heroes) &&
  someOf(heroes.picked, HERO_IDS) &&
  isPlain(heroes.trees) &&
  HERO_IDS.every((id) => {
    const tree = (heroes.trees as Record<string, unknown>)[id];
    return isPlain(tree) && someOf(tree.abilities, HERO_ABILITIES[id].slice(2)) && upgradesFit(tree.upgrades, id) && typeof tree.slot === 'boolean';
  }) &&
  (heroes.next === null || (isPlain(heroes.next) && (HERO_IDS as readonly unknown[]).includes(heroes.next.id) && slotsOk(heroes.next.id as HeroId, heroes.next.slots)));

const slotsOk = (hero: HeroId, slots: unknown): boolean => Array.isArray(slots) && slots.every(isPlain) && slotsFit(hero, slots as unknown as HeroSlot[]);

/** Whether `hero` is none, or a Hero with abilities of its own in its slots, each use of one with its cells of `cells` and the time it has left. */
const heroFits = (hero: unknown, cells: Readonly<Record<string, unknown>>): boolean =>
  hero === null ||
  (isPlain(hero) &&
    (HERO_IDS as readonly unknown[]).includes(hero.id) &&
    slotsOk(hero.id as HeroId, hero.slots) &&
    isPlain(hero.uses) &&
    Object.entries(hero.uses).every(([a, u]) => (hero.slots as HeroSlot[]).some((s) => s.ability === a) && isPlain(u) && Array.isArray(u.cells) && u.cells.every((c) => typeof c === 'string' && Object.hasOwn(cells, c)) && isTime(u.left) && isTime(u.wait) && (u.moved === undefined || u.moved === true)));

/** Whether `counts` is a whole count for each trained caste. */
const byCasteFits = (counts: unknown): boolean => isPlain(counts) && TRAINED.every((c) => isCount(counts[c]));

/** Whether `buildings` are the hive's, each at a whole level. */
const buildingsFit = (buildings: unknown): boolean =>
  isPlain(buildings) && BUILDING_KINDS.map((k) => buildings[k]).every((b) => isPlain(b) && isCount(b.level));

/** Whether `combs` are each on a cell of `cells` (on either side's ground: a cell lost keeps its comb) at a whole level (spec 04, Combs). */
const combsFit = (combs: unknown, cells: Readonly<Record<string, unknown>>): boolean => isPlain(combs) && Object.entries(combs).every(([key, level]) => isPlain(cells[key]) && isCount(level));

/** Cells of the map, each once: Regnum's (spec 06, Virtues; held or lost since), and the demons woken (spec 02, Demons). */
const cellsFit = (cells: unknown, map: Readonly<Record<string, unknown>>): boolean => Array.isArray(cells) && cells.every((k) => typeof k === 'string' && Object.hasOwn(map, k)) && new Set(cells).size === cells.length;

/** Whether `defeat` is a shell of the ladder, the level of the vow it fell under and the credited seconds by then. */
export const defeatFits = (defeat: unknown): boolean => isPlain(defeat) && isShellId(defeat.shell) && isVow(defeat.vow) && typeof defeat.credited === 'number' && defeat.credited >= 0 && (defeat.hero === undefined || defeat.hero === 'every' || (HERO_IDS as readonly unknown[]).includes(defeat.hero));

/** Whether `mark` follows the highest open shell, or names a shell of the ladder (spec 06, Marking). */
const markFits = (mark: unknown): boolean => mark === 'highest' || isShellId(mark);

/** Whether `held` holds something of each planet it names, each as `each` asks: the intentions, and the own lines. */
const byPlanet = (held: unknown, each: (x: unknown) => boolean): boolean => isPlain(held) && Object.entries(held).every(([p, x]) => isPlanet(p) && each(x));

/** Whether `changes` are cells that changed hands, none after the step `played`. */
const changesFit = (changes: unknown, played: number): boolean =>
  Array.isArray(changes) && changes.every((c: unknown) => isPlain(c) && isCount(c.step) && (c.step as number) <= played && typeof c.won === 'boolean' && (c.cell === undefined || typeof c.cell === 'string'));

/** Whether `half` is absent, or a session's first half, by the hive another took over from: its shell, its defeat's place among `defeats` and the step of it, and the hive at its start and at the fall. */
const halfFits = (half: unknown, defeats: number): boolean =>
  half === undefined || (isPlain(half) && isShellId(half.shell) && isCount(half.defeat) && (half.defeat as number) < defeats && (half.fellAt === undefined || isCount(half.fellAt)) && startFits(half.from) && startFits(half.to) && [half.changes, half.before].every((c) => c === undefined || changesFit(c, (half.to as Plain).played as number)) && (half.held === undefined || (Array.isArray(half.held) && half.held.every((k) => typeof k === 'string'))));

/** Whether `reliquaries` are each a shell's reliquaries taken, by place, none twice. */
export const reliquariesFit = (reliquaries: unknown): boolean =>
  isPlain(reliquaries) && Object.entries(reliquaries).every(([id, taken]) => isShellId(id) && Array.isArray(taken) && taken.every(isCount) && new Set(taken).size === taken.length);

/** Whether `queen` holds every Queen power, and each at a whole level. */
const queenFits = (queen: unknown): boolean => isPlain(queen) && (Object.keys(NO_QUEEN) as Power[]).every((p) => isCount(queen[p]));

/** Whether `ladder` names a shell of the ladder and lists its defeats, its completions and the reliquaries ever taken. */
const ladderFits = (ladder: unknown): boolean =>
  isPlain(ladder) && isShellId(ladder.shell) && Array.isArray(ladder.defeats) && ladder.defeats.every(defeatFits) && Array.isArray(ladder.completions) && ladder.completions.every(defeatFits) && reliquariesFit(ladder.reliquaries);

/** A fresh state on the shell `s` attempts, its map laid out on the ground `s`'s map was: its formation, or its rectangle for an attempt saved before #304 (`groundOf`). */
function templateOf(s: GameState): GameState {
  const fresh = initialState(0, s.ladder.shell);
  const cells = isPlain(s.map) && isPlain(s.map.cells) ? s.map.cells : {};
  // What is wanted is a number or `all`, so `ordersFit` checks it, not the template.
  const orders = { ...fresh.orders, wants: null } as unknown as GameState['orders'];
  // Wax and Works are kept by cell, as levels are: `waxFits` and `worksFit` check them.
  return { ...fresh, orders, wax: {}, groundworks: {}, map: layOut(0, groundOf(shellById(s.ladder.shell), cells)) };
}

/** Whether `research` queues only what there is, each once, with pollen put into some of it, each boost done a whole number of times and what the last hive did. */
const researchFits = (research: unknown): boolean =>
  isPlain(research) &&
  someOf(research.queue, RESEARCH) &&
  someOf(research.last, RESEARCH) &&
  byId(research.spent, RESEARCH, (x) => Number.isFinite(x) && (x as number) >= 0) &&
  byId(research.endless, BUILDING_KINDS, isCount);

/** Whether `of` is a record by some of `ids`, each value one `valid` takes. */
const byId = (of: unknown, ids: readonly string[], valid: (x: unknown) => boolean): boolean => isPlain(of) && Object.entries(of).every(([k, x]) => ids.includes(k) && valid(x));

/** All a hive at rest keeps (`RestingHive`). */
const AT_REST: Readonly<Record<keyof RestingHive, true>> = { shell: true, next: true, vow: true, nextVow: true, mark: true, orders: true, honey: true, pollen: true, map: true, buildings: true, combs: true, regnum: true, woken: true, levels: true, groundworks: true, hero: true, abilities: true, research: true, wax: true, husks: true, hive: true };

/** Whether the second slot is null, or bought: empty, or with a hive at rest that would make a game state in the place of the one that plays, on another shell and with another Hero. */
function secondFits(s: GameState): boolean {
  const { second } = s;
  if (second === null) return true;
  if (!isPlain(second) || (second.swapsAt !== 'fall' && second.swapsAt !== 'last') || (second.slot !== 0 && second.slot !== 1)) return false;
  const { hive } = second;
  if (hive === null) return true;
  if (!isPlain(hive) || !Object.keys(AT_REST).every((k) => k in hive) || hive.shell === s.ladder.shell) return false;
  return (s.hero === null || hive.hero?.id !== s.hero.id) && isGameState({ ...playing(s, hive), second: null });
}

/** Whether a decoded `state` has a game state's shape. */
export function isGameState(state: unknown): state is GameState {
  const s = state as GameState;
  return (
    isPlain(state) &&
    ladderFits(state.ladder) &&
    fits(state, templateOf(s)) &&
    markFits(s.mark) &&
    secondFits(s) &&
    historyFits(s.history) &&
    habitsFit(s.habits) &&
    byPlanet(s.intentions, isCount) &&
    byPlanet(s.ownLines, (line) => typeof line === 'string') &&
    (s.session.mode === 'focus' ? isPlanet(s.session.planet) : s.session.planet === null) &&
    isCount(s.habitCount) &&
    cellsFit(s.regnum, s.map.cells) &&
    cellsFit(s.woken, s.map.cells) &&
    planFits(s.plan) &&
    deedsFit(s.deeds) &&
    mapFits(s.map) &&
    someOf(s.abilities, ABILITIES) &&
    researchFits(s.research) &&
    hiveFits(s.hive) &&
    reportFits(s.report) &&
    grimoireFits(s.grimoire) &&
    ordersFit(s.orders, s.map.cells) &&
    buildingsFit(s.buildings) &&
    levelsFit(s.levels, s.map.cells) &&
    worksFit(s.groundworks, s.map.cells) &&
    heroFits(s.hero, s.map.cells) &&
    heroesFit(s.heroes) &&
    waxFits(s.wax, s.map.cells) &&
    husksFit(s.husks, s.map.cells) &&
    combsFit(s.combs, s.map.cells) &&
    isSheet(s.sheet) &&
    isNumbers(s.numbers) &&
    profileFits(s.profile) &&
    queenFits(s.queen) &&
    isVow(s.vow) &&
    typeof s.nextVow === 'boolean' &&
    returningFits(s.hive.returning, s.map.cells) &&
    s.told.every((id: unknown) => typeof id === 'string') &&
    (['owed', 'seen', 'never'] as unknown[]).includes(s.carried) &&
    (['owed', 'seen', 'never'] as unknown[]).includes(s.carriedDeeds) &&
    (['owed', 'seen', 'never'] as unknown[]).includes(s.beganAgain) &&
    (s.session.from === null || startFits(s.session.from)) &&
    halfFits(s.session.half, s.ladder.defeats.length) &&
    (s.report === null || halfFits(s.report.half, s.ladder.defeats.length))
  );
}
