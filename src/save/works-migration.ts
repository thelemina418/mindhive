/**
 * Version 46 of the save (spec 09, Works; #536): the Works, and how many the
 * builders built. Apart from `migrations.ts` for its length. What doesn't
 * fit is passed on for the shape check to reject.
 */
import { isPlain } from './shape';

/** The hive, or the start a report kept of it, with no Work built counted. */
const counted = (kept: unknown): unknown => (isPlain(kept) && isPlain(kept.tally) ? { ...kept, tally: { works: 0, ...kept.tally } } : kept);

/** A session or a report with the start it kept, and its first half's, counted anew. */
function started(holder: unknown): unknown {
  if (!isPlain(holder)) return holder;
  const { from, half } = holder;
  return {
    ...holder,
    ...(from === undefined ? {} : { from: counted(from) }),
    ...(isPlain(half) ? { half: { ...half, from: counted(half.from), to: counted(half.to) } } : {}),
  };
}

/** A version 45 state at version 46: the hive plays on where it stood, with no Work. */
export const withWorks = (state: unknown): unknown => (isPlain(state) ? { ...state, groundworks: {}, hive: counted(state.hive), session: started(state.session), report: started(state.report) } : state);
