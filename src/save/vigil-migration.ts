/**
 * Version 28 of the save (spec 06, Vows in levels; #444): every vow taken
 * at a level, and Unwalled retired for Vigil. Apart from `migrations.ts`
 * for its length. Each step passes on what it does not recognise, for the
 * shape check to reject.
 */
import { isPlain } from './shape';

/** The three vows, as saves from version 28 to 61 keep them by level (#623 made them one). */
const OLD_VOWS: readonly unknown[] = ['adamant', 'vigil', 'ascesis'];

/** Whether `vows` are the three at their levels, as saves from version 28 to 61 keep them: each whole, from I to III. */
export const isLeveled = (vows: unknown): vows is Readonly<Record<string, number>> =>
  isPlain(vows) && Object.entries(vows).every(([v, n]) => OLD_VOWS.includes(v) && Number.isInteger(n) && (n as number) >= 1 && (n as number) <= 3);

/** The steps of unrest a level of Vigil gave. */
export const vigilSteps = (vows: unknown): number => (isPlain(vows) && typeof vows.vigil === 'number' ? 2 * vows.vigil : 0);

/** The vow Vigil replaced, as saves before version 28 name it. */
const OLD_VIGIL = 'unwalled';

/** Whether `vow` names a vow as saves before version 28 kept them: one of the three, or the one Vigil replaced. */
export const isOldVow = (vow: unknown): boolean => vow === OLD_VIGIL || OLD_VOWS.includes(vow);

/**
 * A list of vows as saves before version 28 kept them, each at level I,
 * Unwalled read as Vigil I; anything else passed on as it was.
 */
export function leveled(list: unknown): unknown {
  if (!Array.isArray(list) || !list.every(isOldVow)) return list;
  return Object.fromEntries(list.map((v: string) => [v === OLD_VIGIL ? 'vigil' : v, 1]));
}

/**
 * Whether `vows` are vows as a migration before version 28 may meet them: a
 * list of ids as saves before it kept them, or vows at their levels.
 */
export const isOldVows = (vows: unknown): boolean => (Array.isArray(vows) ? vows.every(isOldVow) : isPlain(vows));

/** A defeat or a completion with its vows at their levels. */
const fellUnder = (d: unknown): unknown => (isPlain(d) ? { ...d, vows: leveled(d.vows) } : d);

/** `list` of defeats or completions, each with its vows at their levels. */
const each = (list: unknown): unknown => (Array.isArray(list) ? list.map(fellUnder) : list);

/**
 * A version 27 state at version 28: the vows bound, those taken for the
 * next attempt, and those of each defeat and completion, each at level I,
 * Unwalled read as Vigil I; so a shell defeated under Unwalled counts as
 * fulfilled under Vigil I.
 */
export function withVigil(state: unknown): unknown {
  if (!isPlain(state)) return state;
  const ladder = isPlain(state.ladder) ? { ...state.ladder, defeats: each(state.ladder.defeats), completions: each(state.ladder.completions) } : state.ladder;
  return { ...state, vows: leveled(state.vows), nextVows: leveled(state.nextVows), ladder };
}
