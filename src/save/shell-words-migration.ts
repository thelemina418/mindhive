/**
 * Version 47 of the save (spec 10, The shells' words; ADR 0038; #532): the
 * raids a hive counted are its surges, and the Grimoire's page of them has
 * the new name. Apart from `migrations.ts` for its length. What doesn't fit
 * is passed on for the shape check to reject.
 */
import { isPlain, renamedEntry } from './shape';

/** The hive, or the start a report kept of it, its raids counted as surges. One an older migration began again counts surges already. */
function counted(kept: unknown): unknown {
  if (!isPlain(kept) || !isPlain(kept.tally) || !('raids' in kept.tally)) return kept;
  const { raids, ...rest } = kept.tally;
  return { ...kept, tally: { surges: raids, ...rest } };
}

/** A session or a report with the start it kept, and its first half's, counted so. */
function started(holder: unknown): unknown {
  if (!isPlain(holder)) return holder;
  const { from, half } = holder;
  return {
    ...holder,
    ...(from === undefined ? {} : { from: counted(from) }),
    ...(isPlain(half) ? { half: { ...half, from: counted(half.from), to: counted(half.to) } } : {}),
  };
}

/** A version 46 state at version 47: the hive plays on where it stood, by the new words. */
export const withSurges = (state: unknown): unknown =>
  isPlain(state) ? { ...state, grimoire: renamedEntry(state.grimoire, 'Raid', 'Surge'), hive: counted(state.hive), session: started(state.session), report: started(state.report) } : state;
