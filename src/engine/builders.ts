/**
 * The builders (spec 09, Bees, Places; Cells): which of the hive's cells
 * they raise, the order that says which kind comes first (the priority), and
 * a second of their work. They raise the six lowest held cells, a cell of
 * the priority counted lower than it is, two in full on each and the rest
 * crowding all six. A cell with a Work under way comes before them all, and
 * their work there goes to the Work (spec 09, Works). Pure.
 */
import { levelIn, workedOn } from './cell-levels';
import { byKey, hiveFrontOf } from './front';
import { NOT_ACTING, type Acting } from './hero-rules';
import { depthOf, HEART, neighbours, type Cell } from './map';
import { crowdOn, worksAs } from './places';
import type { Shell } from './shells';
import { TUNING } from './tuning';
import { PRIORITIES, type CellLevels, type GameState, type Groundworks, type OrderReadout, type Priority } from './state';
import { besideYards, stoodIn, workAsks } from './work-rules';

type Cells = Readonly<Record<string, Cell>>;

/** The held cells the priority names: the deposits, the cells of the front, or the Heart. */
export function priorityCells(shell: Shell, cells: Cells, priority: Priority): ReadonlySet<string> {
  if (priority === 'front') return new Set(hiveFrontOf(shell, cells));
  if (priority === 'heart') return new Set([HEART]);
  return new Set(Object.keys(cells).filter((k) => cells[k]!.side === 'hive' && cells[k]!.yield > 1));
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
 * crowd all of them evenly. The cells of `groundworks` with a Work under way
 * come before the lowest, and beside a Yard the work is faster. While a
 * Raising day acts they are all on its cell, each in full, and the held cells
 * beside may gain a share of it with no builder there (spec 09, Heroes).
 */
export function builderPosts(shell: Shell, cells: Cells, levels: CellLevels, first: ReadonlySet<string>, builders: number, each: number, groundworks: Groundworks = {}, acting: Pick<Acting, 'raising' | 'keystone'> = NOT_ACTING): BuilderPost[] {
  if (builders <= 0) return [];
  const yards = besideYards(shell, stoodIn(groundworks, acting));
  const faster = (key: string): number => yards.get(key) ?? 1;
  const day = acting.raising;
  if (day !== null && cells[day.cell]?.side === 'hive') {
    const beside = day.beside > 0 ? neighbours(shell, day.cell).filter((k) => cells[k]?.side === 'hive') : [];
    return [{ key: day.cell, builders, rate: builders * each * faster(day.cell) }, ...beside.map((key) => ({ key, builders: 0, rate: builders * each * day.beside * faster(key) }))];
  }
  const waits = (key: string): number => (groundworks[key]?.stands === false ? 0 : 1);
  const { cells: most, ahead } = TUNING.builders;
  const places = TUNING.places.builders;
  const spots = Object.keys(cells)
    .filter((k) => cells[k]!.side === 'hive')
    .map((key) => ({ key, low: levelIn(levels, key) - (first.has(key) ? ahead : 0), work: levels[key]?.work ?? 0, waits: waits(key) }))
    .sort((a, b) => a.waits - b.waits || a.low - b.low || b.work - a.work || depthOf(shell, a.key) - depthOf(shell, b.key) || byKey(a.key, b.key))
    .slice(0, most);
  const over = Math.max(0, builders - places * spots.length);
  return spots
    .map(({ key }, i): BuilderPost => {
      const n = Math.max(0, Math.min(places, builders - i * places)) + crowdOn(over, spots.length, i);
      return { key, builders: n, rate: worksAs(n, places) * each * faster(key) };
    })
    .filter((p) => p.builders > 0);
}

/** What a second's building leaves: the cells' levels and the Works, with how many levels rose in all and how many Works were finished. */
export interface Built {
  readonly levels: CellLevels;
  readonly groundworks: Groundworks;
  readonly risen: number;
  readonly finished: number;
}

/** `levels` and `groundworks` once each cell of `posts` has had a second's work: to its Work while one is under way (× `faster`, an Architect's), what is left past it to its level. */
export function builtUp(levels: CellLevels, posts: readonly BuilderPost[], groundworks: Groundworks = {}, faster = 1): Built {
  if (posts.length === 0) return { levels, groundworks, risen: 0, finished: 0 };
  const out: Record<string, { level: number; work: number }> = { ...levels };
  let works = groundworks;
  let risen = 0;
  let finished = 0;
  for (const { key, rate } of posts) {
    const was = out[key] ?? { level: 0, work: 0 };
    let left = rate;
    const at = works[key];
    if (at !== undefined && !at.stands) {
      const work = at.work + rate * faster;
      left = (work - workAsks(was.level)) / faster;
      const stands = left >= -1e-9 * work;
      works = { ...works, [key]: { ...at, work: stands ? 0 : work, stands } };
      if (!stands) continue;
      finished++;
      left = Math.max(0, left);
    }
    out[key] = workedOn(was.level, was.work, left);
    risen += out[key].level - was.level;
  }
  return { levels: out, groundworks: works, risen, finished };
}

/** The priority as it reads: `deposits`, `the front`, `the Heart`. */
const PRIORITY_WORDS: Readonly<Record<Priority, string>> = { deposits: 'deposits', front: 'the front', heart: 'the Heart' };

/** Whether `setPriority` would change something: a priority, and not the one set. */
export const mayPrioritise = (state: Pick<GameState, 'orders'>, priority: Priority): boolean => PRIORITIES.includes(priority) && priority !== state.orders.priority;

/** `state` with the builders' priority set. */
export const setPriority = (state: GameState, priority: Priority): GameState => ({ ...state, orders: { ...state.orders, priority } });

/** The priority's readout: `Priority · deposits`. */
export const priorityReadout = (state: Pick<GameState, 'orders'>): OrderReadout => ({ name: 'Priority', value: PRIORITY_WORDS[state.orders.priority], effect: null });
