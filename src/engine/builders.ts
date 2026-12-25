/**
 * The builders (spec 09, Bees, Places; Cells): which of the hive's cells
 * they raise, the order that says which kind comes first (the priority), and
 * a second of their work. They raise the six lowest held cells, a cell of
 * the priority counted lower than it is, two in full on each and the rest
 * crowding all six. Pure.
 */
import { levelIn, workedOn } from './cell-levels';
import { byKey, hiveFrontOf } from './front';
import { depthOf, type Cell } from './map';
import { crowdOn, worksAs } from './places';
import type { Shell } from './shells';
import { TUNING } from './tuning';
import { PRIORITIES, type Buildings, type CellLevels, type GameState, type OrderReadout, type Priority } from './state';

type Cells = Readonly<Record<string, Cell>>;

/** The held cells the priority names: the deposits, the cells of the front, or the cells the buildings stand on, the Heart's among them. */
export function priorityCells(shell: Shell, cells: Cells, buildings: Buildings, priority: Priority): ReadonlySet<string> {
  if (priority === 'front') return new Set(hiveFrontOf(shell, cells));
  const held = Object.keys(cells).filter((k) => cells[k]!.side === 'hive');
  if (priority === 'deposits') return new Set(held.filter((k) => cells[k]!.yield > 1));
  const stood = new Set(Object.values(buildings).map((b) => b.cell));
  return new Set(held.filter((k) => stood.has(k)));
}

/** Builders at work on a cell: how many, those crowding among them, and the work they do there a second. */
export interface BuilderPost {
  readonly key: string;
  readonly builders: number;
  readonly rate: number;
}

/**
 * Where `builders` working `each` a second raise the held ground (spec 09,
 * Cells): the `builders.cells` lowest held cells, a cell `first` names
 * counted `builders.ahead` levels lower than it is. Ties go to the cell with
 * the most work done, so a cell begun is finished, then to the nearest the
 * Heart, then by key. Each takes its places in that order, and the rest
 * crowd all of them evenly.
 */
export function builderPosts(shell: Shell, cells: Cells, levels: CellLevels, first: ReadonlySet<string>, builders: number, each: number): BuilderPost[] {
  if (builders <= 0) return [];
  const { cells: most, ahead } = TUNING.builders;
  const places = TUNING.places.builders;
  const spots = Object.keys(cells)
    .filter((k) => cells[k]!.side === 'hive')
    .map((key) => ({ key, low: levelIn(levels, key) - (first.has(key) ? ahead : 0), work: levels[key]?.work ?? 0 }))
    .sort((a, b) => a.low - b.low || b.work - a.work || depthOf(shell, a.key) - depthOf(shell, b.key) || byKey(a.key, b.key))
    .slice(0, most);
  const over = Math.max(0, builders - places * spots.length);
  return spots
    .map(({ key }, i): BuilderPost => {
      const n = Math.max(0, Math.min(places, builders - i * places)) + crowdOn(over, spots.length, i);
      return { key, builders: n, rate: worksAs(n, places) * each };
    })
    .filter((p) => p.builders > 0);
}

/** `levels` once each cell of `posts` has had a second's work, with how many levels `risen` in all. */
export function builtUp(levels: CellLevels, posts: readonly BuilderPost[]): { levels: CellLevels; risen: number } {
  if (posts.length === 0) return { levels, risen: 0 };
  const out: Record<string, { level: number; work: number }> = { ...levels };
  let risen = 0;
  for (const { key, rate } of posts) {
    const was = out[key] ?? { level: 0, work: 0 };
    out[key] = workedOn(was.level, was.work, rate);
    risen += out[key].level - was.level;
  }
  return { levels: out, risen };
}

/** The priority as it reads: `deposits`, `the front`, `under the buildings`. */
const PRIORITY_WORDS: Readonly<Record<Priority, string>> = { deposits: 'deposits', front: 'the front', buildings: 'under the buildings' };

/** Whether `setPriority` would change something: a priority, and not the one set. */
export const mayPrioritise = (state: Pick<GameState, 'orders'>, priority: Priority): boolean => PRIORITIES.includes(priority) && priority !== state.orders.priority;

/** `state` with the builders' priority set. */
export const setPriority = (state: GameState, priority: Priority): GameState => ({ ...state, orders: { ...state.orders, priority } });

/** The priority's readout: `Priority · deposits`. */
export const priorityReadout = (state: Pick<GameState, 'orders'>): OrderReadout => ({ name: 'Priority', value: PRIORITY_WORDS[state.orders.priority], effect: null });
