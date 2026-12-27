/**
 * What the Works do (spec 09, Works; GLOSSARY.md, Work): each one held
 * cell's improvement, read by the rule it changes, so `play` and every
 * readout read the same. One under way does nothing yet. Ordering them and
 * how many a hive may have are `groundworks.ts`'s. Pure.
 */
import { cellWork } from './cell-levels';
import { neighbours } from './map';
import type { Shell } from './shells';
import { TUNING } from './tuning';
import type { Groundworks, WorkKind } from './state';

/** The cells each kind of Work stands on. */
export type Stood = Readonly<Record<WorkKind, ReadonlySet<string>>>;

/** The cells of `groundworks` whose Work stands, by kind. */
export function stoodIn(groundworks: Groundworks): Stood {
  const out: Record<WorkKind, Set<string>> = { granary: new Set(), yard: new Set(), gatehouse: new Set(), rampart: new Set(), trench: new Set(), spire: new Set() };
  for (const [key, w] of Object.entries(groundworks)) if (w.stands) out[w.kind].add(key);
  return out;
}

/** No Work standing. */
export const NO_WORKS: Stood = stoodIn({});

/** The builders' work a Work asks on a cell at `level`: `works.asks` × what the cell's next level does. */
export const workAsks = (level: number): number => TUNING.works.asks * cellWork(level);

/** The workers' places on the held cell `key`: `places.workers`, and a Granary's more. */
export const workerPlaces = (stood: Stood, key: string): number => TUNING.places.workers + (stood.granary.has(key) ? TUNING.works.granary : 0);

/** What a bee crowding does, of one in its place, where a Work eases it (`eased`): a Granary's workers, a Gatehouse's soldiers. */
export const crowdDoes = (eased: ReadonlySet<string>, key: string): number => (eased.has(key) ? TUNING.works.crowd : TUNING.crowd.does);

/** The soldiers' places at an edge struck from `from`, where one has `places` without a Work: a Gatehouse's twice as many. */
export const placesFrom = (stood: Stood, from: string, places: number): number => places * (stood.gatehouse.has(from) ? TUNING.works.gatehouse : 1);

/** How much faster chandlers lay wax on `key`: a Trench's. */
export const laidFaster = (stood: Stood, key: string): number => (stood.trench.has(key) ? TUNING.works.trench : 1);

/** The cells beside a Yard, where builders work `works.yard` × as fast. Two don't stack. */
export const besideYards = (shell: Shell, stood: Stood): ReadonlySet<string> => new Set([...stood.yard].flatMap((key) => neighbours(shell, key)));
