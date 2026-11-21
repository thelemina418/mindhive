/**
 * The shape check a loaded save must pass: the state
 * against a fresh `initialState()`, and the hive's cells on their own, since
 * which cell holds which state depends on the seed and on play.
 */
import { initialState, type GameState } from '../engine/engine';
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

/** The shape a saved state must have, the hive's cells checked by `cellsFit` instead. */
const template = (): unknown => {
  const fresh = initialState();
  return { ...fresh, hive: { ...fresh.hive, cells: {} } };
};

/** Whether a decoded `state` has a game state's shape: `fits` the template, and its hive's cells `cellsFit`. */
export function isGameState(state: unknown): state is GameState {
  return fits(state, template()) && cellsFit((state as GameState).hive.cells);
}
