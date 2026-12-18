/**
 * Where the champions stand and what they add (spec 04, The tended hive,
 * Building kinds): they go together to where the push points, the held cell
 * beside the push's first cell whose warmth reaches the most of that cell's
 * edges, and each edge of the cell they stand on and of the held cells
 * beside it takes one more soldier for each champion, an edge into a close
 * elite none. The strike's hook (`championEdges`): the soldiers' room counts
 * it now, and the strike across the edges (#341) adds it to each edge's cap.
 * Pure.
 */
import { byKey, frontOf, strikeOrder } from './front';
import { neighbours, type Cell } from './map';
import { shellOf, type Shell } from './shells';
import { rallyInEffect } from './rally';
import { warmthAt, warmthOf, type Warmth } from './warmth';
import { levelsOf } from './buildings';
import { TUNING } from './tuning';
import type { GameState } from './state';

type Cells = Readonly<Record<string, Cell>>;

/** Whether a cell of hers is a close elite, which takes no champion's soldier: none until the elites are placed (#341). */
export type Closed = (key: string) => boolean;

const NONE_CLOSED: Closed = () => false;

/**
 * The held cell the champions stand on, beside `lead`, the push's first cell:
 * the one whose warmth reaches most of `lead`'s edges (the warmths of the
 * held cells beside `lead` that are it or beside it, added up), then the
 * warmest, then by key. Null with no held cell beside it.
 */
export function championPost(shell: Shell, cells: Cells, warmth: Warmth, lead: string): string | null {
  const edges = neighbours(shell, lead).filter((a) => cells[a]?.side === 'hive');
  const reach = (c: string): number => edges.reduce((n, a) => (a === c || neighbours(shell, c).includes(a) ? n + warmthAt(warmth, a) : n), 0);
  return edges.sort((a, b) => reach(b) - reach(a) || warmthAt(warmth, b) - warmthAt(warmth, a) || byKey(a, b))[0] ?? null;
}

/**
 * The soldiers `champions` standing on `post` add across the edge from the
 * held cell `from` into her cell `into`: one each where `from` is `post` or
 * beside it, none into a close elite.
 */
export const championEdges =
  (shell: Shell, post: string | null, champions: number, closed: Closed = NONE_CLOSED) =>
  (into: string, from: string): number =>
    post !== null && champions > 0 && !closed(into) && (from === post || neighbours(shell, post).includes(from)) ? champions : 0;

/** The champions the armouries have room for that the hive has: those past the room are soldiers again. */
export const championsAtWork = (state: Pick<GameState, 'hive' | 'buildings' | 'buildingLevels'>): number =>
  Math.min(state.hive.champions, TUNING.armoury.room * levelsOf(state.buildings, state.buildingLevels, 'armoury'));

/** The soldiers' room the `champions` on `post` add over every edge of the front in `cells`. */
export function championsRoomIn(shell: Shell, cells: Cells, post: string | null, champions: number, closed: Closed = NONE_CLOSED): number {
  const edge = championEdges(shell, post, champions, closed);
  let n = 0;
  for (const k of frontOf(shell, cells)) for (const a of neighbours(shell, k)) if (cells[a]?.side === 'hive') n += edge(k, a);
  return n;
}

/** Where the champions stand now: beside the first cell of the strike's order, by the push and the rally marker. Null with no front. */
export function championPostNow(state: GameState): string | null {
  const shell = shellOf(state);
  const cells = state.map.cells;
  const lead = strikeOrder(shell, cells, { push: state.orders.push, rally: rallyInEffect(state) })[0];
  return lead === undefined ? null : championPost(shell, cells, warmthOf(shell, cells, state.levels), lead);
}

/** The soldiers' room the champions add now. */
export function championsRoom(state: GameState): number {
  const champions = championsAtWork(state);
  return champions === 0 ? 0 : championsRoomIn(shellOf(state), state.map.cells, championPostNow(state), champions);
}
