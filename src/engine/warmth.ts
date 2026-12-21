/**
 * Warmth, cell levels and builders (spec 02, The tended hive, Levels and
 * warmth; Each step 3): the Heart's warmth over the held ground, faded
 * across every held cell on the way out and less across a built-up one, the
 * way it takes to the front, and where the builders build up. Pure.
 */
import { byKey } from './front';
import { depthOf, HEART, neighbours, type Cell } from './map';
import { TUNING } from './tuning';
import type { Shell } from './shells';
import type { CellLevels } from './state';

type Cells = Readonly<Record<string, Cell>>;

/** The highest level a held cell is built up to. */
export const TOP_LEVEL = TUNING.levels.work.length;

/** A cell's level in `levels`: 0 where none is kept. */
export const levelIn = (levels: CellLevels, key: string): number => levels[key]?.level ?? 0;

/** The warmth over the held ground: each held cell's, the Heart's 1, and the cell each was reached from on its warmest way. A held cell cut off from the Heart has none. */
export interface Warmth {
  readonly of: ReadonlyMap<string, number>;
  readonly from: ReadonlyMap<string, string>;
}

/** What carries the warmth further or adds to it (spec 07, as revised): the loss across each held cell ÷ `kept` (☉'s blessing), each cell's warmth × `at` (☉'s 1-point talismans there), the cells that give warmth as the Heart does (`sources`, ☉'s 2-point talismans, #428), and the cells whose shortest way to the Heart loses nothing (`ways`, ☉'s 3-point one, #433). */
export interface Glow {
  readonly kept: number;
  readonly at: (key: string) => number;
  readonly sources?: readonly string[];
  readonly ways?: readonly string[];
  /** Claritas's rank (spec 06, The spheres' virtues): the held cells within this many of the Heart lose no warmth. None when absent. */
  readonly clear?: number;
  /** The cells as warm as the Heart (Lamed's, spec 06, The paths' virtues), passing it on as a source does. None when absent. */
  readonly hot?: readonly string[];
  /** The cells a Focalor chills (spec 02, The shells' demons): the warmth lost across each × `demons.focalor`. None when absent. */
  readonly chill?: ReadonlySet<string>;
}

/** No blessing and no talisman on the warmth. */
export const NO_GLOW: Glow = { kept: 1, at: () => 1 };

/**
 * The Heart's warmth over the held ground of `cells`: 1 at the Heart, and
 * on each held cell the most any way through held ground gives it, each
 * cell on the way, itself included, passing on `levels.carry` at its level,
 * its loss ÷ `glow.kept` (× `demons.focalor` where a Focalor chills it). Every carry is below 1, so the warmest cells are
 * settled first; ties by key. Each cell's warmth is then × `glow.at`, which
 * adds to that cell's own and is not passed on.
 */
export function warmthOf(shell: Shell, cells: Cells, levels: CellLevels, glow: Glow = NO_GLOW): Warmth {
  const of = new Map<string, number>([[HEART, 1]]);
  const from = new Map<string, string>();
  const done = new Set<string>();
  const open = [HEART];
  // A second source starts as the Heart does; a cell on a lossless way passes on all it has.
  for (const k of [...(glow.sources ?? []), ...(glow.hot ?? [])]) {
    if (k === HEART || cells[k]?.side !== 'hive') continue;
    of.set(k, 1);
    open.push(k);
  }
  const lossless = losslessWays(shell, cells, glow.ways ?? []);
  const clear = glow.clear ?? 0;
  while (open.length > 0) {
    open.sort((a, b) => of.get(b)! - of.get(a)! || byKey(a, b));
    const k = open.shift()!;
    if (done.has(k)) continue;
    done.add(k);
    for (const n of neighbours(shell, k)) {
      if (n === HEART || done.has(n) || cells[n]?.side !== 'hive') continue;
      const chilled = glow.chill?.has(n) ? TUNING.demons.focalor : 1;
      const w = of.get(k)! * (lossless.has(n) || depthOf(shell, n) <= clear ? 1 : Math.max(0, 1 - (chilled * (1 - TUNING.levels.carry[levelIn(levels, n)]!)) / glow.kept));
      if (w > (of.get(n) ?? 0) + 1e-12) {
        of.set(n, w);
        from.set(n, k);
        open.push(n);
      }
    }
  }
  if (glow.at === NO_GLOW.at) return { of, from };
  return { of: new Map([...of].map(([k, w]) => [k, w * glow.at(k)])), from };
}

/** The held cells along the shortest way of held cells from the Heart to each of `ways` (ties by key, found afresh from `cells`), the Heart left out: where ☉'s 3-point talisman loses no warmth (spec 07, #433). */
export function losslessWays(shell: Shell, cells: Cells, ways: readonly string[]): ReadonlySet<string> {
  const out = new Set<string>();
  if (ways.length === 0) return out;
  const back = new Map<string, string>([[HEART, HEART]]);
  for (let ring = [HEART]; ring.length > 0; ) {
    const next: string[] = [];
    for (const k of ring) for (const n of [...neighbours(shell, k)].sort(byKey)) {
      if (back.has(n) || cells[n]?.side !== 'hive') continue;
      back.set(n, k);
      next.push(n);
    }
    ring = next.sort(byKey);
  }
  for (const w of ways) for (let k = w; back.has(k) && k !== HEART; k = back.get(k)!) out.add(k);
  return out;
}

/** A held cell's warmth in `warmth`: 0 where the Heart's doesn't reach. */
export const warmthAt = (warmth: Warmth, key: string): number => warmth.of.get(key) ?? 0;

/**
 * The way to the front: for each cell of hers beside held ground, its
 * warmest held neighbour (ties by key) and every held cell its warmth came
 * through from the Heart, the Heart left out.
 */
export function wayToFront(shell: Shell, cells: Cells, warmth: Warmth, front: readonly string[]): ReadonlySet<string> {
  const way = new Set<string>();
  for (const k of front) {
    const beside = neighbours(shell, k).filter((n) => cells[n]?.side === 'hive');
    const warmest = beside.sort((a, b) => warmthAt(warmth, b) - warmthAt(warmth, a) || byKey(a, b))[0];
    for (let n = warmest; n !== undefined && n !== HEART; n = warmth.from.get(n)) way.add(n);
  }
  return way;
}

/** A builder at work: the cell it builds up and the work it does there a second. */
export interface BuilderPost {
  readonly key: string;
  readonly rate: number;
}

/**
 * Where builders working at `rates` a second (fastest first, `builderRates`)
 * build up the held ground (spec 02, Each step 3): at most
 * `builders.perCell` to a cell, the fastest first, on cells short of the top level, the Heart never: the lowest
 * level first, a cell on the way to the front counted one level lower than
 * it is, then cells on the way before others, then the nearest the Heart,
 * then by key. Builders past the cells left wait.
 */
export function builderPosts(shell: Shell, cells: Cells, levels: CellLevels, way: ReadonlySet<string>, rates: readonly number[]): BuilderPost[] {
  const on = (k: string): number => (way.has(k) ? 1 : 0);
  const cellsLeft = Object.keys(cells)
    .filter((k) => k !== HEART && cells[k]!.side === 'hive' && levelIn(levels, k) < TOP_LEVEL)
    .sort((a, b) => levelIn(levels, a) - on(a) - (levelIn(levels, b) - on(b)) || on(b) - on(a) || depthOf(shell, a) - depthOf(shell, b) || byKey(a, b));
  const out: BuilderPost[] = [];
  let next = 0;
  for (const key of cellsLeft) {
    for (let i = 0; i < TUNING.builders.perCell && next < rates.length; i++, next++) out.push({ key, rate: rates[next]! });
    if (next >= rates.length) break;
  }
  return out;
}

/** `levels` once each builder of `posts` has done a second's work: a cell reaching its next level's work rises a level and starts the next from 0. With whether any rose, and how many levels `risen`. */
export function builtUp(levels: CellLevels, posts: readonly BuilderPost[]): { levels: CellLevels; rose: boolean; risen: number } {
  if (posts.length === 0) return { levels, rose: false, risen: 0 };
  const out: Record<string, { level: number; work: number }> = { ...levels };
  let risen = 0;
  for (const { key, rate } of posts) {
    const was = out[key] ?? { level: 0, work: 0 };
    if (was.level >= TOP_LEVEL) continue;
    const work = was.work + rate;
    if (work >= TUNING.levels.work[was.level]! - 1e-9) {
      out[key] = { level: was.level + 1, work: 0 };
      risen++;
    } else out[key] = { level: was.level, work };
  }
  return { levels: out, rose: risen > 0, risen };
}
