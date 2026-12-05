/**
 * The shape check a loaded save must pass: the state
 * against a fresh `initialState()`, and the hive's cells, the sign levels,
 * the Queen levels and the history entries on their own, since which cell holds which state depends on the seed and on
 * play, and a fresh game has no levels to compare against.
 */
import { initialState, isDecan, isElementLevel, isFocusLength, isThreshold, isSign, isVow, QUEEN_ITEMS, SHELLS, TITHES, TREE_ORDER, TUNING, type GameState } from '../engine/engine';
import { isNum } from '../engine/num';

export type Plain = Record<string, unknown>;
export const isPlain = (x: unknown): x is Plain => x !== null && typeof x === 'object' && !Array.isArray(x);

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

/**
 * Whether `cells` is a cell-state record: every cell a known kind, a sealed one
 * with its resistance a `Num`. Checked apart from `fits`, since which cell
 * holds which state depends on the seed and on play, not on a template.
 */
function cellsFit(cells: unknown): boolean {
  if (!isPlain(cells)) return false;
  return Object.values(cells).every(
    (c) =>
      isPlain(c) &&
      (c.kind === 'heart' ||
        c.kind === 'open' ||
        c.kind === 'unmapped' ||
        (c.kind === 'sealed' && isNum(c.resistance) && 'sanctum' in c && 'lock' in c)),
  );
}

/** Whether `x` is an Hour as saved: null, or a planet's name (spec 15). */
const isHour = (x: unknown): boolean => x === null || (typeof x === 'string' && (TREE_ORDER as readonly string[]).includes(x));

/** Whether `x` is a non-negative whole number. */
const isCount = (x: unknown): boolean => typeof x === 'number' && Number.isInteger(x) && x >= 0;

/** Whether `zodiac` is a record of sign levels, each a non-negative whole number. */
const levelsFit = (zodiac: unknown): boolean =>
  isPlain(zodiac) && Object.values(zodiac).every(isCount);

/** Whether `elements` is a record of element levels: each one of the five's, a non-negative whole number (spec 19). */
const elementsFit = (elements: unknown): boolean => levelsFit(elements) && Object.keys(elements as Plain).every(isElementLevel);

/** Whether `queen` is a record of Queen row levels: each a known item's, a non-negative whole number within its cap. */
const queenFits = (queen: unknown): boolean =>
  levelsFit(queen) &&
  Object.entries(queen as Plain).every(([item, level]) => {
    const known = QUEEN_ITEMS.find((q) => q.item === item);
    const cap = known && TUNING.queen[known.item].cap;
    return known !== undefined && (cap === null || (level as number) <= cap!);
  });

/** Whether `decans` is a record of decan levels, each a known decan's, a non-negative whole number. */
const decansFit = (decans: unknown): boolean => levelsFit(decans) && Object.keys(decans as Plain).every(isDecan);

/** Whether `revealed` lists known decans. */
const revealedFit = (revealed: unknown): boolean => Array.isArray(revealed) && revealed.every(isDecan);

/** The holders a sanctum may have: the seven planets and the Supernals. */
const HOLDERS: readonly string[] = [...TREE_ORDER, 'Supernals'];

/**
 * Whether `sanctums` maps sanctum holders (planets, or the Supernals) to cell
 * keys: which holders a hive placed depends on its arc, not a template.
 */
const sanctumsFit = (sanctums: unknown): boolean =>
  isPlain(sanctums) && Object.entries(sanctums).every(([holder, k]) => HOLDERS.includes(holder) && typeof k === 'string');

/** The planets an averse shell may be laid for: every planet but ♄ (#35). */
const SHELL_PLANETS: readonly string[] = SHELLS.map((s) => s.planet);

/**
 * Whether `shells` maps planets with an averse shell to cell keys: which
 * shells a hive laid depends on its arc, not a template.
 */
const shellsFit = (shells: unknown): boolean =>
  isPlain(shells) && Object.entries(shells).every(([planet, k]) => SHELL_PLANETS.includes(planet) && typeof k === 'string');

/** Whether `signShells` maps signs to cell keys (#45): which a hive laid depends on its arc, not a template. */
const signShellsFit = (signShells: unknown): boolean =>
  isPlain(signShells) && Object.entries(signShells).every(([sign, k]) => isSign(sign) && typeof k === 'string');

/** Whether `crystals` is a list of cell keys, each a cell of the hive's own `cells`. */
const crystalsFit = (crystals: unknown, cells: Plain): boolean =>
  Array.isArray(crystals) && crystals.every((k) => typeof k === 'string' && Object.hasOwn(cells, k));

/**
 * Whether `history` is a list of history entries: each a focus session's
 * (`at`, `habit`, `hour`, `credited`, `honey`, and `start` when kept), a breather's (`at`, `seconds`,
 * `honey`, `released`) or a swarm's (`at`, `jelly` a `Num`, `swarms` a whole
 * number). Checked apart from `fits`, since a fresh game's history is empty.
 */
const historyFits = (history: unknown): boolean =>
  Array.isArray(history) &&
  history.every((e) => {
    if (!isPlain(e) || typeof e.at !== 'number') return false;
    switch (e.kind) {
      case 'session':
        return (
          (e.habit === null || typeof e.habit === 'string') &&
          isHour(e.hour) &&
          typeof e.credited === 'number' &&
          isNum(e.honey) &&
          (e.start === undefined || typeof e.start === 'number')
        );
      case 'breather':
        return typeof e.seconds === 'number' && isNum(e.honey) && isNum(e.released);
      case 'swarm':
        return isNum(e.jelly) && isCount(e.swarms);
      default:
        return false;
    }
  });

/**
 * Whether `autoSwarm` is the auto-swarm setting: `on` true or false, and its
 * threshold null or a whole `Num` of at least 1 (#55). Checked apart from
 * `fits`, since a fresh game's threshold is null, which `fits` lets anything match.
 */
const autoSwarmFits = (autoSwarm: unknown): boolean =>
  isPlain(autoSwarm) &&
  typeof autoSwarm.on === 'boolean' &&
  'threshold' in autoSwarm &&
  (autoSwarm.threshold === null || (isNum(autoSwarm.threshold) && isThreshold(autoSwarm.threshold)));

/**
 * Whether `plan` is a plan: its habit null or an id, its Hour null or a planet, its length null,
 * `untimed` or a focus length (#81). Checked apart from `fits`, since a fresh
 * game's plan is all null, which `fits` lets anything match.
 */
const planFits = (plan: unknown): boolean =>
  isPlain(plan) &&
  'habit' in plan &&
  'hour' in plan &&
  'length' in plan &&
  (plan.habit === null || typeof plan.habit === 'string') &&
  isHour(plan.hour) &&
  (plan.length === null || plan.length === 'untimed' || (typeof plan.length === 'number' && isFocusLength(plan.length)));

/**
 * Whether `habits` is a list of habits: each an id, a name and a planet, and
 * archived true or false (#92). Checked apart from `fits`, since a fresh
 * game has no habits.
 */
const habitsFit = (habits: unknown): boolean =>
  Array.isArray(habits) &&
  habits.every((h) => isPlain(h) && typeof h.id === 'string' && typeof h.name === 'string' && typeof h.planet === 'string' && typeof h.archived === 'boolean');

/**
 * Whether `vows` holds the three lists of vows (spec 17): taken, fulfilled
 * and rewarding, each naming known vows only. Checked apart from `fits`,
 * since a fresh game's lists are empty.
 */
const vowsFit = (vows: unknown): boolean =>
  isPlain(vows) && [vows.taken, vows.fulfilled, vows.rewards].every((list) => Array.isArray(list) && list.every(isVow));

/** The shape a saved state must have, the hive's cells, sanctums and shells checked by `cellsFit`, `sanctumsFit` and `shellsFit` instead. */
const template = (): unknown => {
  const fresh = initialState();
  return { ...fresh, hive: { ...fresh.hive, cells: {}, sanctums: {}, shells: {}, signShells: {} } };
};

/**
 * Whether a decoded `state` has a game state's shape: `fits` the template, its
 * hive's cells `cellsFit`, its sanctums `sanctumsFit`, its shells `shellsFit` and `signShellsFit`, its crystals `crystalsFit`, its sign levels `levelsFit`, its element levels `elementsFit`, its Queen levels
 * `queenFits`, its decans `decansFit` and `revealedFit`, its history `historyFits`, its habits `habitsFit`, its Stones made `isCount`, its auto-swarm setting `autoSwarmFits`, its plan `planFits`, its tithe one of `TITHES` and its vows `vowsFit`.
 */
export function isGameState(state: unknown): state is GameState {
  const s = state as GameState;
  return (
    fits(state, template()) &&
    cellsFit(s.hive.cells) &&
    sanctumsFit(s.hive.sanctums) &&
    shellsFit(s.hive.shells) &&
    signShellsFit(s.hive.signShells) &&
    crystalsFit(s.hive.crystals, s.hive.cells as Plain) &&
    levelsFit(s.zodiac) &&
    elementsFit(s.elements) &&
    queenFits(s.queen) &&
    decansFit(s.decans) &&
    revealedFit(s.revealedDecans) &&
    historyFits(s.history) &&
    habitsFit(s.habits) &&
    isCount(s.stonesMade) &&
    autoSwarmFits(s.autoSwarm) &&
    planFits(s.plan) &&
    TITHES.includes(s.tithe) &&
    vowsFit(s.vows)
  );
}
