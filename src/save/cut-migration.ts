/**
 * Version 36 of the save (spec 09; #474): the layers the deeper hive cuts
 * are gone, and what a save held of them with it: the talismans placed,
 * Somnium's picks, the kit, Temenos, the nectaries, the champions and Teth's
 * soldiers, the champions' training, and what the tally counted of them. The
 * hive in play goes on, and the jelly Temenos cost is paid back. Apart from
 * `migrations.ts` for its length. Each step passes on what it does not
 * recognise, for the shape check to reject.
 */
import { add } from '../engine/num';
import { encode, numOf } from './codec';
import { isPlain, type Plain } from './shape';

/** The building kind version 36 no longer has. */
const NECTARY = 'nectary';

/** What Temenos cost: its one level's price, the same in every version that sold it. */
const TEMENOS_PRICE = 20;

/** The Grimoire's entries version 36 no longer has. */
const RETIRED_ENTRIES: readonly unknown[] = ['Harry', 'Nectary', 'Champion', 'Kit', 'Blessing', 'Talisman'];

/** `record` without `keys`. */
const without = (record: Plain, keys: readonly string[]): Plain => Object.fromEntries(Object.entries(record).filter(([k]) => !keys.includes(k)));

/** Counts by kind without the nectary's. */
const counts = (byKind: unknown): unknown => (isPlain(byKind) ? without(byKind, [NECTARY]) : byKind);

/** A hive's life, or a report's start, with nothing of the cut layers in it. The champions and Teth's soldiers were counted in the brood, so they are workers and soldiers again. */
function lived(hive: unknown): unknown {
  if (!isPlain(hive)) return hive;
  const tally = isPlain(hive.tally) ? { ...without(hive.tally, ['trained', 'trainedByHive', 'trainingHoney', 'harried']), builtUp: counts(hive.tally.builtUp) } : hive.tally;
  return { ...without(hive, ['champions', 'sworn']), deployed: counts(hive.deployed), buildingsLost: counts(hive.buildingsLost), tally };
}

/** A session or a report with the starts it keeps, its first half's among them, read by `lived`. */
function started(holder: unknown): unknown {
  if (!isPlain(holder)) return holder;
  const { from, half } = holder;
  return { ...holder, ...(isPlain(from) ? { from: lived(from) } : {}), ...(isPlain(half) ? { half: { ...half, from: lived(half.from), to: lived(half.to) } } : {}) };
}

/** `list` without the retired entries. */
const entries = (list: unknown): unknown => (Array.isArray(list) ? list.filter((c) => !RETIRED_ENTRIES.includes(c)) : list);

/** The cells of `record` that `gone` takes, left out. */
const cleared = (record: unknown, gone: readonly string[]): unknown => (isPlain(record) ? without(record, gone) : record);

/**
 * A version 35 state at version 36. A nectary, standing or marked, goes with
 * its level, its place in the build-up order and the propolis it held; every
 * other building stays, though the planets no longer grant the propolis it
 * was placed with (`propolis`). A comb on a cell that is no deposit goes: only
 * ♀'s talisman could work one, and it slept without it.
 */
export function withoutCutLayers(state: unknown): unknown {
  if (!isPlain(state)) return state;
  const { buildings, sites, combs, orders, queen, grimoire } = state;
  const cells = isPlain(state.map) && isPlain(state.map.cells) ? state.map.cells : {};
  const nectaries = [buildings, sites].flatMap((placed) => (isPlain(placed) ? Object.keys(placed).filter((k) => placed[k] === NECTARY) : []));
  const asleep = isPlain(combs) ? Object.keys(combs).filter((k) => isPlain(cells[k]) && cells[k].yield === 1) : [];
  const refund = isPlain(state.jelly) && isPlain(queen) && typeof queen.temenos === 'number' && queen.temenos > 0 ? TEMENOS_PRICE : 0;
  return {
    ...without(state, ['somnium', 'kit', 'talismans', 'temenos']),
    ...(refund > 0 ? { jelly: encode(add(numOf(state.jelly), refund)) } : {}),
    queen: isPlain(queen) ? without(queen, ['temenos']) : queen,
    buildings: cleared(buildings, nectaries),
    sites: cleared(sites, nectaries),
    buildingLevels: cleared(state.buildingLevels, nectaries),
    propolisHeld: cleared(state.propolisHeld, nectaries),
    combs: cleared(combs, asleep),
    orders: isPlain(orders) ? { ...without(orders, ['train']), ...(Array.isArray(orders.buildUp) ? { buildUp: orders.buildUp.filter((k: unknown) => !nectaries.includes(k as string)) } : {}) } : orders,
    hive: lived(state.hive),
    session: started(state.session),
    report: started(state.report),
    grimoire: isPlain(grimoire) ? { ...grimoire, seen: entries(grimoire.seen), flagged: entries(grimoire.flagged) } : grimoire,
  };
}
