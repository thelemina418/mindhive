/**
 * What the Works do (spec 09, Works; GLOSSARY.md, Work): each one held
 * cell's improvement, read by the rule it changes, so `play` and every
 * readout read the same. One under way does nothing yet. Ordering them and
 * how many a hive may have are `groundworks.ts`'s. Pure.
 */
import { cellWork, levelIn } from './cell-levels';
import { neighbours, type Cell } from './map';
import { actingNow, NOT_ACTING, type Acting } from './hero-rules';
import type { Shell } from './shells';
import { TUNING } from './tuning';
import type { CellLevels, GameState, Groundworks, WorkKind } from './state';

/** The cells each kind of Work stands on, each with how many times over it adds what it adds: once, and more under a Keystone (spec 09, Heroes). */
export type Stood = Readonly<Record<WorkKind, ReadonlyMap<string, number>>>;

/** The cells of `groundworks` whose Work stands, by kind, with what `acting` makes of them. */
export function stoodIn(groundworks: Groundworks, { keystone }: Pick<Acting, 'keystone'> = NOT_ACTING): Stood {
  const out: Record<WorkKind, Map<string, number>> = { granary: new Map(), yard: new Map(), gatehouse: new Map(), rampart: new Map(), trench: new Map(), spire: new Map() };
  for (const [key, w] of Object.entries(groundworks)) if (w.stands) out[w.kind].set(key, keystone?.cells.includes(key) ? keystone.by : 1);
  return out;
}

/** The Works standing now, as the hive's Hero leaves them. */
export const stoodOf = (state: Pick<GameState, 'groundworks' | 'hero' | 'ladder' | 'map'>): Stood => stoodIn(state.groundworks, actingNow(state));

/** A rate a Work makes × `more`, adding what it adds `times` over. */
const addedTo = (more: number, times: number | undefined): number => 1 + (more - 1) * (times ?? 0);

/** No Work standing. */
export const NO_WORKS: Stood = stoodIn({});

/** The builders' work a Work asks on a cell at `level`: `works.asks` × what the cell's next level does. */
export const workAsks = (level: number): number => TUNING.works.asks * cellWork(level);

/** The workers' places on the held cell `key`: `places.workers`, and a Granary's more. */
export const workerPlaces = (stood: Stood, key: string): number => TUNING.places.workers + TUNING.works.granary * (stood.granary.get(key) ?? 0);

/** What a bee crowding does, of one in its place, where a Work eases it (`eased`): a Granary's workers, a Gatehouse's soldiers. */
export const crowdDoes = (eased: ReadonlyMap<string, number>, key: string): number => TUNING.crowd.does + (TUNING.works.crowd - TUNING.crowd.does) * (eased.get(key) ?? 0);

/** The soldiers' places at an edge struck from `from`, where one has `places` without a Work: a Gatehouse's twice as many. */
export const placesFrom = (stood: Stood, from: string, places: number): number => places * addedTo(TUNING.works.gatehouse, stood.gatehouse.get(from));

/** How much faster chandlers lay wax on `key`: a Trench's. */
export const laidFaster = (stood: Stood, key: string): number => addedTo(TUNING.works.trench, stood.trench.get(key));

/** How much faster builders work on each cell beside a Yard: `works.yard` ×. Two don't stack: the better counts. */
export function besideYards(shell: Shell, stood: Stood): ReadonlyMap<string, number> {
  const out = new Map<string, number>();
  for (const [yard, times] of stood.yard) for (const key of neighbours(shell, yard)) out.set(key, Math.max(out.get(key) ?? 1, addedTo(TUNING.works.yard, times)));
  return out;
}

/**
 * The levels and Works of the cells `taken` under an Architect's Footings
 * (spec 09, Heroes): each at the level of the best held before beside it,
 * where that is above its own, and with `work` a Work standing on each, free
 * of the Lodge: a Granary on a deposit, a Gatehouse on any other.
 */
export function footed(shell: Shell, cells: Readonly<Record<string, Cell>>, taken: ReadonlySet<string>, work: boolean, { levels, groundworks }: { readonly levels: CellLevels; readonly groundworks: Groundworks }): { levels: CellLevels; groundworks: Groundworks } {
  const raised = [...taken].flatMap((key) => {
    const best = Math.max(0, ...neighbours(shell, key).filter((n) => cells[n]?.side === 'hive' && !taken.has(n)).map((n) => levelIn(levels, n)));
    return best > levelIn(levels, key) ? [[key, { level: best, work: 0 }] as const] : [];
  });
  const come = work ? [...taken].map((key) => [key, { kind: cells[key]!.yield > 1 ? ('granary' as const) : ('gatehouse' as const), work: 0, stands: true, free: true as const }] as const) : [];
  return { levels: { ...levels, ...Object.fromEntries(raised) }, groundworks: { ...groundworks, ...Object.fromEntries(come) } };
}
