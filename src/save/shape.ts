/**
 * The shape check a loaded save must pass: the state
 * against a fresh `initialState()`, and the hive's cells, the sign levels and
 * the Queen levels on their own, since which cell holds which state depends on the seed and on
 * play, and a fresh game has no levels to compare against.
 */
import { initialState, QUEEN_ITEMS, TUNING, type GameState } from '../engine/engine';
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

/** Whether `zodiac` is a record of sign levels, each a non-negative whole number. */
const levelsFit = (zodiac: unknown): boolean =>
  isPlain(zodiac) && Object.values(zodiac).every((l) => typeof l === 'number' && Number.isInteger(l) && l >= 0);

/** Whether `queen` is a record of Queen row levels: each a known item's, a non-negative whole number within its cap. */
const queenFits = (queen: unknown): boolean =>
  levelsFit(queen) &&
  Object.entries(queen as Plain).every(([item, level]) => {
    const known = QUEEN_ITEMS.find((q) => q.item === item);
    const cap = known && TUNING.queen[known.item].cap;
    return known !== undefined && (cap === null || (level as number) <= cap!);
  });

/** Whether `sanctums` maps planets to cell keys: which planets a hive placed depends on its arc, not a template. */
const sanctumsFit = (sanctums: unknown): boolean => isPlain(sanctums) && Object.values(sanctums).every((k) => typeof k === 'string');

/** The shape a saved state must have, the hive's cells and sanctums checked by `cellsFit` and `sanctumsFit` instead. */
const template = (): unknown => {
  const fresh = initialState();
  return { ...fresh, hive: { ...fresh.hive, cells: {}, sanctums: {} } };
};

/**
 * Whether a decoded `state` has a game state's shape: `fits` the template, its
 * hive's cells `cellsFit`, its sign levels `levelsFit` and its Queen levels `queenFits`.
 */
export function isGameState(state: unknown): state is GameState {
  const s = state as GameState;
  return fits(state, template()) && cellsFit(s.hive.cells) && sanctumsFit(s.hive.sanctums) && levelsFit(s.zodiac) && queenFits(s.queen);
}
