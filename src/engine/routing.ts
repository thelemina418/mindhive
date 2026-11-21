/**
 * The router: the hive's analytic rates, computed from the layout alone
 * (02-hive.md, Routing and rates). Pure, and cached per hive, so it is
 * recomputed only when the layout changes, never per tick.
 */
import { add, D, mul, ZERO, type Num } from './num';
import { HEART, hexOf, keyOf, neighbours, type CellKey, type Hex, type Hive } from './hive';
import { CATALOGUE, TUNING, type Element, type Qi } from './catalogue';

/** One source's route: the cells from the source to the Heart, both included, or null when stranded. */
export interface Route {
  readonly source: Hex;
  readonly cells: readonly Hex[] | null;
  /**
   * The tint of the qi leaving each cell of `cells` (after that cell's glyph
   * has applied its principle), null while raw; the Heart's entry is the tint
   * the qi arrives with. Null when stranded.
   */
  readonly tints: readonly (Element | null)[] | null;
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
function flowAlong(hive: Hive, cells: readonly Hex[], emitted: number, fixing: boolean) {
  let qi: Qi = { rate: D(emitted), tint: null, fixed: ZERO };
  const tints: (Element | null)[] = [];
  for (const c of cells) {
    const content = hive.contents[keyOf(c)];
    if (content?.kind === 'glyph') qi = CATALOGUE[content.variety].step(qi, fixing);
    tints.push(qi.tint);
  }
  return { qi, tints };
}

/** Arriving qi becomes honey at ×(1 + its element's zodiac multiplier); raw qi at ×1. */
const honeyOf = (qi: Qi): Num => mul(qi.rate, 1 + (qi.tint ? TUNING.zodiac[qi.tint] : 0));

function compute(hive: Hive, fixing: boolean): HiveRates {
  let honey = ZERO;
  let tide = ZERO;
  const routes: Route[] = [];
  for (const [k, content] of Object.entries(hive.contents)) {
    if (content.kind !== 'glyph') continue;
    const emitted = CATALOGUE[content.variety].emits;
    if (emitted === undefined) continue;
    const source = hexOf(k);
    const cells = route(hive, source);
    // A stranded source makes nothing (ADR-0001).
    if (!cells) {
      routes.push({ source, cells, tints: null });
      continue;
    }
    const { qi, tints } = flowAlong(hive, cells, emitted, fixing);
    routes.push({ source, cells, tints });
    honey = add(honey, honeyOf(qi));
    tide = add(tide, qi.fixed);
  }
  return { honey, tide, diversion: {}, routes };
}

/** Whether the hive is producing in flow or in a breather; Salt fixes Tide only in flow. */
export type Producing = 'flow' | 'breather';

const cache = new WeakMap<Hive, Partial<Record<Producing, HiveRates>>>();

/**
 * The hive's rates per second at speed ×1, in flow (the default) or in a
 * breather, where nothing is fixed into Tide. The hive is immutable, so the
 * result is cached per hive.
 */
export function hiveRates(state: { readonly hive: Hive }, mode: Producing = 'flow'): HiveRates {
  let byMode = cache.get(state.hive);
  if (!byMode) cache.set(state.hive, (byMode = {}));
  return (byMode[mode] ??= compute(state.hive, mode === 'flow'));
}
