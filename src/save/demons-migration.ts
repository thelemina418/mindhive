/**
 * Version 33 of the save (#454): elites renamed demons (spec 02, Demons),
 * and the demons that send husks of their own (The shells' demons). The
 * Grimoire's Elite entry, read or flagged, is its Demon entry, and her husks
 * keep no demon's spell yet: none had sent one. Nothing else a save holds
 * names a demon: they stand on the formation, not in the save. A state of
 * the wrong shape is passed on for the shape check.
 */
import { isPlain, renamedEntry } from './shape';

/** The Grimoire's entry for demons before version 33. */
export const OLD_DEMON_ENTRY = 'Elite';

/** `state` with the Grimoire's Elite entry renamed Demon, and her husks keeping no demon's spell. */
export function withDemons(state: unknown): unknown {
  if (!isPlain(state) || !isPlain(state.grimoire)) return state;
  const husks = isPlain(state.husks) ? { ...state.husks, demons: isPlain(state.husks.demons) ? state.husks.demons : {} } : state.husks;
  return { ...state, husks, grimoire: renamedEntry(state.grimoire, OLD_DEMON_ENTRY, 'Demon') };
}

/** Version 35 (the review of #459): `state` keeping the demons its attempt has woken, none before; a demon near the front wakes again from the ground as it is played. */
export const withWoken = (state: unknown): unknown => (isPlain(state) ? { ...state, woken: Array.isArray(state.woken) ? state.woken : [] } : state);
