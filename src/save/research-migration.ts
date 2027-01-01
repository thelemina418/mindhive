/**
 * Version 68 of the save (spec 09, Research; #716): what a hive's scouts
 * study, in both its hives, and what they finished in its tally and in the
 * start a session or report kept, and the Grimoire's page of it. The literals are version 68's own.
 */
import { isPlain } from './shape';

const none = () => ({ queue: [], spent: {}, endless: {}, last: [] });

/** What holds a tally, with nothing in it researched. */
const counted = (kept: unknown): unknown => (isPlain(kept) && isPlain(kept.tally) ? { ...kept, tally: { ...kept.tally, researched: [] } } : kept);

/** A session or report with its start counted, and its first half's. */
function started(holder: unknown): unknown {
  if (!isPlain(holder)) return holder;
  const { half } = holder;
  return { ...holder, ...('from' in holder ? { from: counted(holder.from) } : {}), ...(isPlain(half) ? { half: { ...half, from: counted(half.from), to: counted(half.to) } } : {}) };
}

/** A hive, playing or at rest, with nothing studied. */
const studying = (hive: Record<string, unknown>): Record<string, unknown> => ({ ...hive, research: none(), hive: counted(hive.hive) });

/** The Grimoire's page of pollen under its new name. */
const renamed = (grimoire: unknown): unknown =>
  isPlain(grimoire) && Array.isArray(grimoire.seen) ? { ...grimoire, seen: grimoire.seen.map((c: unknown) => (c === 'Pollen and abilities' ? 'Pollen and research' : c)) } : grimoire;

export function withResearch(state: unknown): unknown {
  if (!isPlain(state)) return state;
  const { second } = state;
  return { ...studying(state), session: started(state.session), report: started(state.report), grimoire: renamed(state.grimoire), second: isPlain(second) && isPlain(second.hive) ? { ...second, hive: studying(second.hive) } : second };
}
