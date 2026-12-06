/**
 * The honey breakdown (spec 12): how the hive's honey/s is made, grouped by
 * factor rather than by route, read from the router's own walks
 * (`HiveRates.walks`). Pure.
 *
 * Honey is a sum over routes of products, so a factor's share of it depends
 * on what came before. Each row's `effect` is taken in a fixed order: the
 * honey/s with this factor and every earlier one, over the honey/s with only
 * the earlier ones. So the sources' qi/s times every row's effect is the
 * honey/s, exactly.
 */
import { add, div, mul, toNumber, ZERO, type Num } from './num';
import { keyOf, TREE_ORDER, type Hive, type Planet } from './hive';
import { CATALOGUE, TUNING } from './catalogue';
import { hiveRates, sameFactor, type HiveRates, type Producing, type RouteFactor, type WalkRecord } from './routing';
import { elementWorth, levelFor } from './elements';
import { unsealedPlanets } from './habits';
import type { GameState, LevelledQi } from './state';

/**
 * Honey per second in a focus session for this layout (GLOSSARY **Ledger**):
 * what the hive as it stands would make each second of focus, whatever mode
 * it is in now. The one measure the ledger's rate in tending (#187), a
 * purchase's preview (#201) and the held glyph's per-cell preview (#204) read.
 */
export const focusHoney = (state: GameState): Num => honeyPerSecond(hiveRates(state, 'focus'), 'focus');

/**
 * Honey per second the hive makes in `mode`, from its rates there: a
 * breather's run ×`TUNING.breather`. The ledger's rate (#187) reads it with
 * the rates it already has, so it and `focusHoney` are one measure.
 */
export const honeyPerSecond = (rates: Pick<HiveRates, 'honey'>, mode: Producing): Num =>
  mode === 'breather' ? mul(rates.honey, TUNING.breather) : rates.honey;

/** One factor of the breakdown. */
export interface BreakdownRow {
  readonly factor: RouteFactor;
  /** What this factor multiplies the hive's honey/s by, after every row before it. */
  readonly effect: number;
  /**
   * The routes it acts on: for a planet's `through`, the routes through one of its
   * glyphs; for any other factor, those it changes.
   */
  readonly routes: number;
  /**
   * The factor on one route: ×1 for a planet's `through`, or for any other
   * factor its strongest on any route, the one furthest from ×1 either way
   * (Sulphur's on the route that passes most, a drain's harshest).
   */
  readonly nominal: number;
}

export interface HoneyBreakdown {
  /** The sources: how many of each planet's, and the qi/s they emit before any path's factor. */
  readonly sources: { readonly count: number; readonly byPlanet: Readonly<Partial<Record<Planet, number>>>; readonly qi: Num };
  /** How many sources have a route to the Heart: the M of `N/M routes`. */
  readonly routes: number;
  /** The factors in turn; the sources' qi/s times every `effect` is `honey`. */
  readonly rows: readonly BreakdownRow[];
  /** The element levels whose qi reaches the Heart worth more than ×1, and how much more. */
  readonly elements: readonly { readonly element: LevelledQi; readonly bonus: number }[];
  /** The honey/s, as the ledger shows it. */
  readonly honey: Num;
}

/** The order the factors are taken in: at emission, along the route, then at the Heart. */
const ORDER: readonly RouteFactor[] = [
  'stranded',
  'Ayin',
  'Yod',
  'Heh',
  'Nun',
  'Sulphur',
  'Mercury',
  'cardinal',
  'fixed',
  'mutable',
  ...TREE_ORDER.flatMap((planet) => (['through', 'shapes', 'rectified', 'dignity'] as const).map((part) => ({ part, planet }))),
  'Zeus',
  'crystal',
  'Salt',
  'drain',
  'diverted',
  'Gimel',
  'Stone',
  'element',
  'Queen',
];

/** Whether `factor` is a planet's `through`, and that planet. */
const throughOf = (factor: RouteFactor): Planet | null => (typeof factor === 'object' && factor.part === 'through' ? factor.planet : null);

/** The product of a walk's ratios for `factor`, 1 when it took none. */
const ratioOf = (walk: WalkRecord, factor: RouteFactor): number =>
  walk.factors.reduce((product, f) => (sameFactor(f.factor, factor) ? product * f.ratio : product), 1);

/** Whether a walk took `factor` at all, ×1 included. */
const took = (walk: WalkRecord, factor: RouteFactor): boolean => walk.factors.some((f) => sameFactor(f.factor, factor));

/** The ratio furthest from ×1 either way: a boost's greatest, a drain's least (×0 furthest of all). */
const strongest = (ratios: readonly number[]): number =>
  ratios.reduce((best, r) => (Math.abs(Math.log(r)) > Math.abs(Math.log(best)) ? r : best), 1);

const sum = (xs: readonly Num[]): Num => xs.reduce(add, ZERO);

/** The planet of the glyph at a record's source. */
function planetAt(hive: Hive, walk: WalkRecord): Planet | null {
  const content = hive.contents[keyOf(walk.source)];
  return content?.kind === 'glyph' ? CATALOGUE[content.variety].planet : null;
}

/**
 * How `state`'s honey/s is made, factor by factor, read from `rates`: the
 * same rates the ledger reads, in the mode producing now. Every unsealed
 * planet's `through` shows, at `0/M routes` when no route passes its glyphs; any
 * other factor shows only where it changes some route.
 */
export function honeyBreakdown(state: GameState, rates: HiveRates = hiveRates(state)): HoneyBreakdown {
  const walks = rates.walks;
  const unsealed = unsealedPlanets(state);
  const byPlanet: Partial<Record<Planet, number>> = {};
  for (const w of walks) {
    const planet = planetAt(state.hive, w);
    if (planet) byPlanet[planet] = (byPlanet[planet] ?? 0) + 1;
  }
  let current = walks.map((w) => w.emitted);
  const rows: BreakdownRow[] = [];
  for (const factor of ORDER) {
    const planet = throughOf(factor);
    const ratios = walks.map((w) => ratioOf(w, factor));
    const changes = ratios.some((r) => r !== 1);
    if (!changes && !(planet && unsealed.includes(planet))) continue;
    const before = sum(current);
    const next = current.map((qi, i) => mul(qi, ratios[i]!));
    const after = sum(next);
    current = next;
    const effect = before.gt(0) ? toNumber(div(after, before)) : 1;
    const own = walks.filter((w) => w.own);
    const routes = planet ? own.filter((w) => took(w, factor)).length : own.filter((w) => ratioOf(w, factor) !== 1).length;
    const nominal = planet ? 1 : strongest(ratios);
    rows.push({ factor, effect, routes, nominal });
  }
  const levels = new Set(walks.filter((w) => w.made.gt(0)).flatMap((w) => levelFor(w.tint) ?? []));
  const elements = [...levels]
    .map((element) => ({ element, bonus: elementWorth(state.elements, element === 'Raw' ? null : element) - 1 }))
    .filter((e) => e.bonus > 0);
  return {
    sources: { count: walks.length, byPlanet, qi: sum(walks.map((w) => w.emitted)) },
    routes: walks.filter((w) => w.own).length,
    rows,
    elements,
    honey: rates.honey,
  };
}
