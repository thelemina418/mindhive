/**
 * The router: the hive's analytic rates, computed from the layout alone
 * (02-hive.md, Routing and rates). Pure, and cached per hive, so it is
 * recomputed only when the layout changes, never per tick.
 */
import { add, D, ZERO, type Num } from './num';
import { HEART, hexOf, keyOf, neighbours, type CellKey, type Hex, type Hive } from './hive';
import { CATALOGUE, type Qi } from './catalogue';

/** One source's route: the cells from the source to the Heart, both included, or null when stranded. */
export interface Route {
  readonly source: Hex;
  readonly cells: readonly Hex[] | null;
}

export interface HiveRates {
  /** Honey per second made at the Heart. */
  readonly honey: Num;
  /** Qi per second fixed into Tide. */
  readonly tide: Num;
  /** Qi per second diverted into each targeted qliphah, keyed by cell. */
  readonly diversion: Readonly<Record<CellKey, Num>>;
  /** Every source's route, for the renderer. */
  readonly routes: readonly Route[];
}

/**
 * The shortest chain of occupied cells from `source` to the Heart, by BFS that
 * expands neighbours in the order E, NE, NW, W, SW, SE, so the first route
 * found among equals is always the same one. Null when there is none.
 */
function route(hive: Hive, source: Hex): Hex[] | null {
  const heart = keyOf(HEART);
  const parent = new Map<CellKey, CellKey | null>([[keyOf(source), null]]);
  const queue: CellKey[] = [keyOf(source)];
  for (let i = 0; i < queue.length; i++) {
    const here = queue[i]!;
    for (const n of neighbours(hexOf(here))) {
      const k = keyOf(n);
      if (parent.has(k)) continue;
      if (k === heart) {
        const cells = [HEART];
        for (let at: CellKey | null = here; at !== null; at = parent.get(at)!) cells.unshift(hexOf(at));
        return cells;
      }
      if (!hive.contents[k]) continue;
      parent.set(k, here);
      queue.push(k);
    }
  }
  return null;
}

/** Walks a route from source to Heart, each glyph applying its principle once. */
function flowAlong(hive: Hive, cells: readonly Hex[], emitted: number): Qi {
  let qi: Qi = { rate: D(emitted) };
  for (const c of cells) {
    const content = hive.contents[keyOf(c)];
    if (content?.kind === 'glyph') qi = CATALOGUE[content.variety].step(qi);
  }
  return qi;
}

function compute(hive: Hive): HiveRates {
  let honey = ZERO;
  const routes: Route[] = [];
  for (const [k, content] of Object.entries(hive.contents)) {
    if (content.kind !== 'glyph') continue;
    const emitted = CATALOGUE[content.variety].emits;
    if (emitted === undefined) continue;
    const source = hexOf(k);
    const cells = route(hive, source);
    routes.push({ source, cells });
    // A stranded source makes nothing (ADR-0001). Raw qi becomes honey at ×1.
    if (cells) honey = add(honey, flowAlong(hive, cells, emitted).rate);
  }
  return { honey, tide: ZERO, diversion: {}, routes };
}

const cache = new WeakMap<Hive, HiveRates>();

/** The hive's rates. The hive is immutable, so the result is cached per hive. */
export function hiveRates(state: { readonly hive: Hive }): HiveRates {
  let rates = cache.get(state.hive);
  if (!rates) cache.set(state.hive, (rates = compute(state.hive)));
  return rates;
}
