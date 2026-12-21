/**
 * Version 33 of the save (#454): elites renamed demons (spec 02, Demons).
 * The Grimoire's Elite entry, read or flagged, is its Demon entry. Nothing
 * else a save holds names an elite: the demons stand on the formation, not
 * in the save. A state of the wrong shape is passed on for the shape check.
 */
import { isPlain } from './shape';

/** The Grimoire's entry for demons before version 33. */
export const OLD_DEMON_ENTRY = 'Elite';

/** `state` with the Grimoire's Elite entry renamed Demon. */
export function withDemons(state: unknown): unknown {
  if (!isPlain(state) || !isPlain(state.grimoire)) return state;
  const renamed = (list: unknown): unknown => (Array.isArray(list) ? list.map((c: unknown) => (c === OLD_DEMON_ENTRY ? 'Demon' : c)) : list);
  return { ...state, grimoire: { ...state.grimoire, seen: renamed(state.grimoire.seen), flagged: renamed(state.grimoire.flagged) } };
}
