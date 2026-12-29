/**
 * What the Works do (spec 09, Works; GLOSSARY.md, Work): each one held
 * cell's improvement, read by the rule it changes, so `play` and every
 * readout read the same. One under way does nothing yet. Ordering them and
 * how many a hive may have are `groundworks.ts`'s. Pure.
 */
import { cellWork, levelIn } from './cell-levels';
import { distance, heartOf, neighbours, type Cell } from './map';
import { NOT_ACTING, type Acting } from './acting';
import { actingNow } from './hero-rules';
import type { Shell } from './shells';
import { TUNING } from './tuning';
import type { CellLevels, GameState, Groundworks, WorkKind } from './state';

type Cells = Readonly<Record<string, Cell>>;

/** The cells each kind of Work stands on, each with how many times over it adds what it adds: once, and more under a Keystone (spec 09, Heroes). */
export type Stood = Readonly<Record<WorkKind, ReadonlyMap<string, number>>>;

/** The cells of `groundworks` whose Work stands, by kind, with what `acting` makes of them. */
export function stoodIn(groundworks: Groundworks, { keystone }: Pick<Acting, 'keystone'> = NOT_ACTING): Stood {
  const out: Record<WorkKind, Map<string, number>> = { granary: new Map(), gatehouse: new Map(), onager: new Map(), trench: new Map(), spire: new Map(), obelisk: new Map() };
  for (const [key, w] of Object.entries(groundworks)) if (w.stands) out[w.kind].set(key, keystone?.cells.includes(key) ? keystone.by : 1);
  return out;
}

/** The Works standing now, as the hive's Hero leaves them. */
export const stoodOf = (state: Pick<GameState, 'groundworks' | 'hero' | 'abilities' | 'ladder' | 'map'>): Stood => stoodIn(state.groundworks, actingNow(state));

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

/** The shell's cells within `deep` of the ground `from` is the edge of, along the ground: `from` itself, and each layer past it. */
export function shellFrom(shell: Shell, cells: Cells, from: readonly string[], deep: number): Set<string> {
  const seen = new Set(from);
  let edge = from;
  for (let i = 1; i < deep; i++) {
    edge = [...new Set(edge.flatMap((key) => neighbours(shell, key)))].filter((n) => cells[n]?.side === 'shell' && !seen.has(n));
    for (const key of edge) seen.add(key);
  }
  return seen;
}

/** The shell's cells beside the held cell `key`. */
export const facing = (shell: Shell, cells: Cells, key: string): string[] => neighbours(shell, key).filter((n) => cells[n]?.side === 'shell');

/** The shell's cells the soldiers on each Onager strike past those beside it: up to `works.onager` cells farther, over whatever ground, so one behind the front still reaches it. Each with the Onagers it is in reach of. */
export function thrownOn(shell: Shell, cells: Cells, stood: Stood): ReadonlyMap<string, readonly string[]> {
  const out = new Map<string, string[]>();
  if (stood.onager.size === 0) return out;
  const theirs = Object.keys(cells).filter((key) => cells[key]!.side === 'shell');
  for (const [from, times] of stood.onager)
    for (const key of theirs) {
      const far = distance(shell, from, key);
      if (far > 1 && far <= 1 + TUNING.works.onager * times) out.set(key, [...(out.get(key) ?? []), from]);
    }
  return out;
}

/** How much stronger magic is on the shell's cell `key`: `obelisk.gives` × within `obelisk.near` of an Obelisk. Two don't stack: the better counts. */
export const magicOn = (shell: Shell, stood: Stood, key: string): number =>
  Math.max(1, ...[...stood.obelisk].filter(([at]) => distance(shell, at, key) <= TUNING.works.obelisk.near).map(([, times]) => addedTo(TUNING.works.obelisk.gives, times)));

/**
 * The Works moved up onto the cells `taken` under an Architect's Moving day
 * (spec 09, Heroes): onto each at the front, the nearest the shell's heart
 * first, one standing on a held cell beside it that lies farther from the
 * heart, the one facing the fewest of the shell's cells first. A Granary
 * stays. Where it `leaves` one, a Work like it stands on where it was, free
 * of the Lodge. With where each went from and to.
 */
export function movedUp(shell: Shell, cells: Cells, taken: ReadonlySet<string>, leaves: boolean, groundworks: Groundworks): { groundworks: Groundworks; moves: ReadonlyMap<string, string> } {
  const heart = heartOf(shell);
  const far = (key: string): number => distance(shell, key, heart);
  const moves = new Map<string, string>();
  let works = groundworks;
  for (const to of [...taken].sort((a, b) => far(a) - far(b) || (a < b ? -1 : 1))) {
    if (works[to] !== undefined || facing(shell, cells, to).length === 0) continue;
    const from = neighbours(shell, to)
      .filter((n) => cells[n]?.side === 'hive' && !taken.has(n) && !moves.has(n) && works[n]?.stands === true && works[n]!.kind !== 'granary' && far(n) > far(to))
      .sort((a, b) => facing(shell, cells, a).length - facing(shell, cells, b).length || (a < b ? -1 : 1))[0];
    if (from === undefined) continue;
    const { [from]: work, ...rest } = works;
    works = { ...rest, [to]: work!, ...(leaves ? { [from]: { ...work!, free: true as const } } : {}) };
    moves.set(from, to);
  }
  return { groundworks: works, moves };
}

/**
 * The levels and Works of the cells `taken` under an Architect's Footings
 * (spec 09, Heroes): each at the level of the best held before beside it,
 * where that is above its own, and with `work` a Work standing on each, free
 * of the Lodge: a Granary on a deposit, a Gatehouse on any other. One that a
 * Moving day brought stays.
 */
export function footed(shell: Shell, cells: Cells, taken: ReadonlySet<string>, work: boolean, { levels, groundworks }: { readonly levels: CellLevels; readonly groundworks: Groundworks }): { levels: CellLevels; groundworks: Groundworks } {
  const raised = [...taken].flatMap((key) => {
    const best = Math.max(0, ...neighbours(shell, key).filter((n) => cells[n]?.side === 'hive' && !taken.has(n)).map((n) => levelIn(levels, n)));
    return best > levelIn(levels, key) ? [[key, { level: best, work: 0 }] as const] : [];
  });
  const come = work ? [...taken].filter((key) => groundworks[key] === undefined).map((key) => [key, { kind: cells[key]!.yield > 1 ? ('granary' as const) : ('gatehouse' as const), work: 0, stands: true, free: true as const }] as const) : [];
  return { levels: { ...levels, ...Object.fromEntries(raised) }, groundworks: { ...groundworks, ...Object.fromEntries(come) } };
}
