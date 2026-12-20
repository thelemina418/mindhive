/**
 * Version 26 of the save (spec 04, Combs and propolis; #442): the comb a
 * deposit's own build-up, and the allowance renamed propolis. Apart from
 * `migrations.ts` for its length. Each step passes on what it does not
 * recognise, for the shape check to reject.
 */
import { isPlain, type Plain } from './shape';

/** The comb's kind as a building, before version 26. */
const OLD_COMB = 'comb';

/** The Grimoire's entry for propolis before version 26. */
const OLD_ENTRY = 'Allowance';

/** `counts` by kind without the comb's. */
function withoutComb(counts: unknown): unknown {
  if (!isPlain(counts)) return counts;
  const { [OLD_COMB]: _, ...rest } = counts;
  return rest;
}

/** A hive's tally, or a report's start, with no comb counted by kind. */
function uncounted(from: unknown): unknown {
  if (!isPlain(from)) return from;
  const tally = isPlain(from.tally) ? { ...from.tally, builtUp: withoutComb(from.tally.builtUp) } : from.tally;
  return { ...from, deployed: withoutComb(from.deployed), buildingsLost: withoutComb(from.buildingsLost), tally };
}

/** `entries` with every key of `keys` dropped. */
const dropped = (entries: Plain, keys: ReadonlySet<string>): Plain => Object.fromEntries(Object.entries(entries).filter(([k]) => !keys.has(k)));

/**
 * A version 25 state at version 26: a comb building on a deposit becomes
 * that deposit's comb at level 1, and frees its propolis; a comb off a
 * deposit, and a comb site, is removed and frees its propolis. No workers
 * are charged, and nothing else moves. The strength's `points` are its
 * `propolis`, and the Grimoire's entry read keeps its place under its new
 * name. A state the engine wrote at 19 (`tendedHive`) already has both.
 */
export function withCombs(state: unknown): unknown {
  if (!isPlain(state) || !isPlain(state.buildings) || !isPlain(state.sites) || !isPlain(state.map) || !isPlain(state.map.cells)) return state;
  const cells = state.map.cells;
  const gone = new Set([...Object.entries(state.buildings), ...Object.entries(state.sites)].filter(([, kind]) => kind === OLD_COMB).map(([key]) => key));
  const kept = isPlain(state.combs) ? state.combs : {};
  const raised = Object.fromEntries(Object.entries(state.buildings).filter(([key, kind]) => kind === OLD_COMB && isPlain(cells[key]) && (cells[key].yield as number) > 1).map(([key]) => [key, 1]));
  const orders = isPlain(state.orders) && Array.isArray(state.orders.buildUp) ? { ...state.orders, buildUp: state.orders.buildUp.filter((k: unknown) => !gone.has(k as string)) } : state.orders;
  const strength = isPlain(state.strength) && 'points' in state.strength ? (({ points, ...rest }) => ({ ...rest, propolis: points }))(state.strength) : state.strength;
  const renamed = (list: unknown): unknown => (Array.isArray(list) ? list.map((c: unknown) => (c === OLD_ENTRY ? 'Propolis' : c)) : list);
  const grimoire = isPlain(state.grimoire) ? { ...state.grimoire, seen: renamed(state.grimoire.seen), flagged: renamed(state.grimoire.flagged) } : state.grimoire;
  const session = isPlain(state.session) && isPlain(state.session.from) ? { ...state.session, from: uncounted(state.session.from) } : state.session;
  const report = isPlain(state.report) && isPlain(state.report.from) ? { ...state.report, from: uncounted(state.report.from) } : state.report;
  return {
    ...state,
    buildings: dropped(state.buildings, gone),
    sites: dropped(state.sites, gone),
    buildingLevels: isPlain(state.buildingLevels) ? dropped(state.buildingLevels, gone) : state.buildingLevels,
    combs: { ...kept, ...raised },
    orders,
    strength,
    grimoire,
    hive: uncounted(state.hive),
    session,
    report,
  };
}
