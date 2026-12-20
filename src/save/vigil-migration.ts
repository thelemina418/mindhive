/**
 * Version 28 of the save (spec 06, Vows in levels; #444): every vow taken
 * at a level, and Unwalled retired for Vigil. Apart from `migrations.ts`
 * for its length. Each step passes on what it does not recognise, for the
 * shape check to reject.
 */
import { isVowId, type Vows } from '../engine/engine';
import { isPlain } from './shape';

/** The vow Vigil replaced, as saves before version 28 name it. */
const OLD_VIGIL = 'unwalled';

/** Whether `vow` names a vow as saves before version 28 kept them: one of today's, or the one Vigil replaced. */
export const isOldVow = (vow: unknown): boolean => vow === OLD_VIGIL || isVowId(vow);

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
 * list of ids as saves before it kept them, or vows at their levels, as a
 * state written with today's engine holds them.
 */
export const isOldVows = (vows: unknown): boolean => (Array.isArray(vows) ? vows.every(isOldVow) : isPlain(vows));

/** `vows`, which `isOldVows` passed, at their levels for `begin`, which a migration before version 28 calls. */
export const vowsOfOld = (vows: unknown): Vows => leveled(vows) as Vows;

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
