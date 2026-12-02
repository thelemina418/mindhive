/**
 * The router: the hive's analytic rates, computed from the layout, the
 * sign levels, the Queen row and the decans (02-hive.md, Routing and rates; 05-zodiac.md). Pure, and cached
 * per hive, zodiac, Queen and decan levels, so it is recomputed only when one changes, never per tick.
 */
import { add, D, mul, sub, ZERO, type Num } from './num';
import { HEART, hexOf, keyOf, neighbours, ring, shortestChain, type CellKey, type Hex, type Hive, type Planet } from './hive';
import { CATALOGUE, TUNING, type BuiltArc, type Element, type PathName, type Qi } from './catalogue';
import { activePaths, MALKUTH_RING, type ActivePath } from './paths';
import { glyphAt } from './placement';
import { flowAlong, type ConquestFactors, type WalkContext, type WalkFactor } from './walk';
import { meetingsOf, widened } from './meeting';
import { intoTheHeart, type Walked } from './heart';
import { stepsOn } from './reach';
import { elementBonus, rulerMultiplier } from './zodiac';
import { planetRectification, rectifiedLevels } from './rectified';
import { queenConquest, queenMultiplier } from './queen';
import { decanFactors } from './shapes';
import type { DecanLevels, GameState, QueenLevels, SignLevels, Tithe } from './state';
import { dignityPlanets, planetDignity } from './dignity';
import { arcOf, arcRules } from './arc';
import { multiplicatio } from './multiplicatio';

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
  /** Spirit qi per second arriving at the Heart: in Rubedo, what fills the Philosopher's Stone (#52). */
  readonly spirit: Num;
  /** Qi per second fixed into Tide. */
  readonly tide: Num;
  /** Qi per second diverted into each targeted qliphah, keyed by cell; empty with no target. */
  readonly diversion: Readonly<Record<CellKey, Num>>;
  /** Honey per second the diversion costs: honey/s with no target minus honey/s with it. */
  readonly forgone: Num;
  /** Every source's route, for the renderer. */
  readonly routes: readonly Route[];
  /** The active paths with their strengths, in PATHS order. */
  readonly paths: readonly ActivePath[];
  /** The qi passing through each occupied cell that any qi reaches, keyed by cell. */
  readonly byCell: Readonly<Record<CellKey, CellFlow>>;
  /** The honey/s each source's qi makes at the Heart, keyed by the source's cell. */
  readonly bySource: Readonly<Record<CellKey, Num>>;
  /** Every walk's factors, as the router took them, for the honey breakdown (spec 12); a stranded source's too. */
  readonly walks: readonly WalkRecord[];
}

/**
 * A factor on a walk's qi rate, for the honey breakdown: one the walk takes
 * on its way (`WalkFactor`); a path's at emission or at the Heart; a ruler's
 * four parts, its signs', its decans' shapes', its rectification and its
 * Dignity (spec 14); Spirit
 * filling the Stone instead (×0); the element's honey; the Queen row's honey;
 * or a stranded source's (×0).
 */
export type RouteFactor = WalkFactor | PathName | 'stranded' | 'Stone' | 'element' | 'Queen' | RulerFactor;

/** One of a ruler's four parts on a route: its signs', its decans' shapes', its rectification or its Dignity. */
export interface RulerFactor {
  readonly part: 'signs' | 'shapes' | 'rectified' | 'dignity';
  readonly planet: Planet;
}

/** Whether two factors are the same one: a ruler's part by its part and planet, any other by its name. */
export const sameFactor = (a: RouteFactor, b: RouteFactor): boolean =>
  typeof a === 'string' || typeof b === 'string' ? a === b : a.part === b.part && a.planet === b.planet;

/**
 * One walk of qi as the router took it: its source, whether it is the
 * source's own route (not a stretch Nun decays stranded qi into, nor a
 * stranded source), the qi emitted (Multiplicatio's included, no path's),
 * each factor its rate took in turn, and the honey/s it made. The honey is
 * `emitted` × every ratio.
 */
export interface WalkRecord {
  readonly source: Hex;
  readonly own: boolean;
  readonly emitted: Num;
  readonly factors: readonly { readonly factor: RouteFactor; readonly ratio: number }[];
  /** The tint the qi arrives with at the Heart, null while raw or stranded. */
  readonly tint: Qi['tint'];
  readonly made: Num;
}

/** The qi passing through one cell, for the Inspector. */
export interface CellFlow {
  /** qi/s entering the cell, before its glyph acts; a source's own emission included. */
  readonly through: Num;
  /** The sources whose qi passes through the cell, in route order, each once. */
  readonly sources: readonly Hex[];
  /** The Tide/s fixed from the qi here in focus: by its own Luna or Selene, or a Selene beside it; else 0. */
  readonly fixed: Num;
  /** The share of the qi leaving the cell that the qliphoth beside it drain; 0 for a Conduit or the Heart, and in a breather on or beside a Selene. */
  readonly drain: number;
  /** qi/s the glyph diverts into the target, after its drain; 0 unless it is a glyph bordering the target. */
  readonly diverted: Num;
  /** Whether the cell is a meeting: all four elements meet around it, and the qi leaving it is Spirit. */
  readonly meeting: boolean;
  /** Spirit qi/s flowing on from the cell, made here or passing through. */
  readonly spirit: Num;
}

/**
 * The shortest chain of occupied cells from `source` to the Heart, ties going
 * to the earlier direction in E, NE, NW, W, SW, SE order, so the route found
 * among equals is always the same one. Null when there is none. The `avoid`
 * cell, if given, is treated as empty. A jump across one empty cell (Thoth) is
 * one step, and the cell jumped is not on the route.
 */
const route = (hive: Hive, source: Hex, avoid?: Hex): Hex[] | null =>
  shortestChain(source, HEART, (c) => !!hive.contents[keyOf(c)] && !(avoid && keyOf(c) === keyOf(avoid)), stepsOn(hive));

/**
 * An adjacent Aphrodite draws a source's qi into her own route, even when the
 * source has a shorter one: the source's cell, then her route to the Heart.
 * Her route here is her shortest one that does not run back through the
 * source, so the source's glyph applies once; without one she cannot pull it.
 * The first Aphrodite able to pull, in E, NE, NW, W, SW, SE order, wins.
 */
function pulledRoute(hive: Hive, source: Hex): Hex[] | null {
  for (const n of neighbours(source)) {
    if (!glyphAt(hive, n)?.pulls) continue;
    const hers = route(hive, n, source);
    if (hers) return [source, ...hers];
  }
  return null;
}

/**
 * Arriving qi becomes honey at ×its element's triplicity bonus (raw qi counts
 * as Fire) and ×the Queen row's honey multiplier: both only at the Heart (ADR 0001).
 */
const honeyOf = (qi: Qi, zodiac: SignLevels, queen: number): Num => mul(qi.rate, elementBonus(zodiac, qi.tint ?? 'Fire') * queen);

function compute(hive: Hive, zodiac: SignLevels, queenLevels: QueenLevels, decans: DecanLevels, fixing: boolean, arc: BuiltArc, multiplier: Num, tithe: Tithe, dignity: Dignities): HiveRates {
  const { spirit: spiritForms, fillsStone } = arcRules(arc);
  const queen = queenMultiplier(queenLevels);
  // A planet's decans whose shapes the route passes sum into one factor beside its signs' (ADR 0004).
  const decanFactor = decanFactors(hive, decans);
  const paths = activePaths(hive, arc);
  /** A path's strength, 0 while inactive, so `base × strengthOf` is its effect. */
  const strengthOf = (name: PathName) => paths.find((p) => p.path === name)?.strength ?? 0;
  // Ayin: Sol emission +50% × strength, hive-wide, for every source it boosts.
  const ayinBoost = 1 + TUNING.paths.Ayin * strengthOf('Ayin');
  // Yod: every source emits +10% × strength for each ring it lies from the Heart, a layout factor.
  const yod = TUNING.paths.Yod * strengthOf('Yod');
  // Heh: every source emits +20% × strength, once at its emission.
  const heh = 1 + TUNING.paths.Heh * strengthOf('Heh');
  // The tithe sets the share diverted; Tzaddi adds +10 points × strength, never past all of it. Peh: diverted qi ignores this share of the drain.
  const conquest: ConquestFactors = {
    share: Math.min(1, TUNING.tithe[tithe] + (TUNING.paths.Tzaddi / 100) * strengthOf('Tzaddi')),
    ignore: Math.min(1, TUNING.paths.Peh * strengthOf('Peh')),
    // Kaph: the share of its drain an outer-ring qliphah keeps, never below none.
    outer: Math.max(0, 1 - TUNING.paths.Kaph * strengthOf('Kaph')),
    // Teth: qi diverted into a target in the outer ring counts +50% × strength against its resistance.
    // The Queen row's conquest multiplier and Cheth's +25% × strength apply to every target, and to nothing that reaches the Heart.
    // Shin: qi diverted into a ring-5 target counts +25% × strength.
    counts:
      (hive.target && ring(hive.target) === hive.maxRadius ? 1 + TUNING.paths.Teth * strengthOf('Teth') : 1) *
      (hive.target && ring(hive.target) === MALKUTH_RING ? 1 + TUNING.paths.Shin * strengthOf('Shin') : 1) *
      (1 + TUNING.paths.Cheth * strengthOf('Cheth')) *
      queenConquest(queenLevels),
    // Lamed: a locked target counts this share of qi of another tint.
    other: Math.min(1, TUNING.paths.Lamed * strengthOf('Lamed')),
  };
  // Zain: a crystal's factor +0.5 × strength.
  const crystal = TUNING.crystal + TUNING.paths.Zain * strengthOf('Zain');
  // Beth: qi leaving a crystal keeps 1 − 0.5 × strength of its drain, never below none.
  const crystalDrain = Math.max(0, 1 - TUNING.paths.Beth * strengthOf('Beth'));
  // Gimel: Spirit reaching the Heart +50% × strength, once per walk as it arrives.
  const gimel = 1 + TUNING.paths.Gimel * strengthOf('Gimel');
  // Tav: Tide fixed +50% × strength, from no more qi. Qoph: qi leaving a ring-5 glyph keeps 1 − 0.5 × strength of its drain.
  const tideFixed = 1 + TUNING.paths.Tav * strengthOf('Tav');
  const rimDrain = Math.max(0, 1 - TUNING.paths.Qoph * strengthOf('Qoph'));
  // Daleth: a crystal's factor +0.25 × strength for each further crystal on the walk. Vav: Zeus's factor +0.25 × strength.
  const crystalEach = TUNING.paths.Daleth * strengthOf('Daleth');
  const zeusBonus = TUNING.paths.Vav * strengthOf('Vav');
  let honey = ZERO;
  let spirit = ZERO;
  let tide = ZERO;
  const byCell: Record<CellKey, { through: Num; sources: Hex[]; fixed: Num; drain: number; diverted: Num; meeting: boolean; spirit: Num }> = {};
  let diverting = ZERO;
  const bySource: Record<CellKey, Num> = {};
  // Every walk is found first, so the meetings are read from all of them in one pass.
  const routes: Route[] = [];
  const walks: Walk[] = [];
  const stranded: { source: Hex; emitted: Num; issued: Num; atEmission: Noted[] }[] = [];
  const records: WalkRecord[] = [];
  for (const [k, content] of Object.entries(hive.contents)) {
    if (content.kind !== 'glyph') continue;
    const { emits, ayin, kindles } = CATALOGUE[content.variety];
    const source = hexOf(k);
    // Madim emits for each sealed cell beside it within the radius: a layout factor, nothing with none.
    const base = kindles === undefined ? emits : D(kindles * sealedBeside(hive, source));
    if (base === undefined) continue;
    // Multiplicatio (#54) multiplies every source's emission once, in `Num`, so all that flows from it scales.
    const emitted = mul(mul(ayin ? mul(base, ayinBoost) : base, (1 + yod * ring(source)) * heh), multiplier);
    const atEmission: Noted[] = [
      ...(ayin ? [{ factor: 'Ayin' as const, ratio: ayinBoost }] : []),
      { factor: 'Yod', ratio: 1 + yod * ring(source) },
      { factor: 'Heh', ratio: heh },
    ];
    const issued = mul(base, multiplier);
    const cells = pulledRoute(hive, source) ?? route(hive, source);
    bySource[k] = ZERO;
    // A stranded source makes nothing (ADR-0001), unless Nun decays its qi into a route.
    if (!cells) stranded.push({ source, emitted, issued, atEmission });
    else walks.push({ source, cells, emitted, route: routes.length, issued, noted: atEmission });
    routes.push({ source, cells, tints: null });
  }
  // Nun: a share of each stranded source's raw emission enters the nearest
  // route cell and flows on to the Heart from there, through every glyph it
  // meets, as a walk of its own: each planet's multiplier at its first glyph on that stretch.
  const decay = TUNING.paths.Nun * strengthOf('Nun');
  if (decay > 0) {
    for (const { source, emitted, issued, atEmission } of stranded) {
      const into = nearestRouteTail(routes, source);
      if (into) walks.push({ source, cells: into, emitted: mul(emitted, decay), route: null, issued, noted: [...atEmission, { factor: 'Nun', ratio: decay }] });
      else records.push(strandedRecord(source, issued));
    }
  } else for (const { source, issued } of stranded) records.push(strandedRecord(source, issued));
  // Before ♄ is unsealed no Spirit forms (`ArcRules.spirit`): no meeting, and every walk arrives as walked.
  const meetings = spiritForms ? meetingsOf(hive, walks) : new Set<CellKey>();
  const atTheHeart = spiritForms ? intoTheHeart : (_h: Hive, _c: readonly Hex[], walked: Walked) => walked;
  // Tzedek widens a meeting at or beside it: the qi leaving it and the glyphs beside it turns Spirit too.
  const context: WalkContext = { hive, fixing, conquest, meetings: widened(hive, meetings), crystal, crystalDrain, crystalEach, zeusBonus, tideFixed, rimDrain };
  // Runs each walk's qi to the Heart, banking its honey, Spirit and Tide; a source's own route keeps its tints.
  for (const { source, cells, emitted, route: at, issued, noted } of walks) {
    const factors = [...noted];
    const note = (factor: RouteFactor, ratio: number) => factors.push({ factor, ratio });
    const passing = (k: CellKey, entering: Num, fixed: Num, drain: number, diverted: Num, leaving: Num) => {
      const cell = (byCell[k] ??= { through: ZERO, sources: [], fixed: ZERO, drain, diverted: ZERO, meeting: meetings.has(k), spirit: ZERO });
      cell.through = add(cell.through, entering);
      cell.fixed = add(cell.fixed, fixed);
      cell.diverted = add(cell.diverted, diverted);
      cell.spirit = add(cell.spirit, leaving);
      diverting = add(diverting, diverted);
      if (!cell.sources.some((s) => keyOf(s) === keyOf(source))) cell.sources.push(source);
    };
    // A rectified planet's multiplier takes its factor here too, once per route (#46), and so does its Dignity (spec 14).
    const ruler = (planet: Planet) => {
      const parts = [rulerMultiplier(zodiac, planet), decanFactor(planet, cells), planetRectification(hive, planet), dignity[planet] ?? 1] as const;
      note({ part: 'signs', planet }, parts[0]);
      note({ part: 'shapes', planet }, parts[1]);
      note({ part: 'rectified', planet }, parts[2]);
      note({ part: 'dignity', planet }, parts[3]);
      return parts[0] * parts[1] * parts[2] * parts[3];
    };
    const arrived = atTheHeart(hive, cells, flowAlong(context, cells, emitted, ruler, passing, note));
    const { tints } = arrived;
    const qi = arrived.qi.tint === 'Spirit' && gimel !== 1 ? { ...arrived.qi, rate: mul(arrived.qi.rate, gimel) } : arrived.qi;
    if (arrived.qi.tint === 'Spirit') note('Gimel', gimel);
    // In Rubedo, Spirit at the Heart fills the Stone instead of making honey (#52).
    const stone = fillsStone && qi.tint === 'Spirit';
    const made = stone ? ZERO : honeyOf(qi, zodiac, queen);
    if (stone) note('Stone', 0);
    else {
      note('element', elementBonus(zodiac, qi.tint ?? 'Fire'));
      note('Queen', queen);
    }
    records.push({ source, own: at !== null, emitted: issued, factors, tint: qi.tint, made });
    bySource[keyOf(source)] = add(bySource[keyOf(source)] ?? ZERO, made);
    honey = add(honey, made);
    if (qi.tint === 'Spirit') spirit = add(spirit, qi.rate);
    tide = add(tide, qi.fixed);
    if (at !== null) routes[at] = { source, cells, tints };
  }
  if (!hive.target) return { honey, spirit, tide, diversion: {}, forgone: ZERO, routes, paths, byCell, bySource, walks: records };
  // What the target costs: the same layout's honey without it.
  const untargeted = compute({ ...hive, target: null }, zodiac, queenLevels, decans, fixing, arc, multiplier, tithe, dignity).honey;
  const diversion = { [keyOf(hive.target)]: diverting };
  return { honey, spirit, tide, diversion, forgone: sub(untargeted, honey), routes, paths, byCell, bySource, walks: records };
}

/** A factor noted before the walk: a path's at emission. */
type Noted = { readonly factor: RouteFactor; readonly ratio: number };

/** A stranded source's record: its qi makes nothing. */
const strandedRecord = (source: Hex, issued: Num): WalkRecord => ({ source, own: false, emitted: issued, factors: [{ factor: 'stranded', ratio: 0 }], tint: null, made: ZERO });

/** One walk of qi to the Heart: a source's route, or a stretch Nun decays stranded qi into (`route` null). */
interface Walk {
  readonly source: Hex;
  readonly cells: readonly Hex[];
  readonly emitted: Num;
  /** The index of the source's own route in `routes`, whose tints this walk gives; null for a Nun stretch. */
  readonly route: number | null;
  /** The source's emission before any path's factor, Multiplicatio's included. */
  readonly issued: Num;
  /** The paths' factors on its emission, Nun's included. */
  readonly noted: readonly Noted[];
}

/** How many sealed cells within the arc's radius border `cell`. */
const sealedBeside = (hive: Hive, cell: Hex): number =>
  neighbours(cell).filter((n) => ring(n) <= hive.maxRadius && hive.cells[keyOf(n)]?.kind === 'sealed').length;

/** Hex distance between two cells. */
const distance = (a: Hex, b: Hex): number => ring({ q: a.q - b.q, r: a.r - b.r });

/**
 * The rest of the route from the route cell nearest `from` (the Heart
 * included), or null when no source has a route. Ties go to the cell met first
 * walking the routes in order, each from source to Heart.
 */
function nearestRouteTail(routes: readonly Route[], from: Hex): readonly Hex[] | null {
  let best: { cells: readonly Hex[]; at: number; d: number } | null = null;
  for (const { cells } of routes) {
    cells?.forEach((c, at) => {
      const d = distance(c, from);
      if (!best || d < best.d) best = { cells, at, d };
    });
  }
  const found = best as { cells: readonly Hex[]; at: number } | null;
  return found && found.cells.slice(found.at);
}

/** Whether the hive is producing in focus or in a breather; Salt fixes Tide only in focus. */
export type Producing = 'focus' | 'breather';

/** The sign levels of a state that holds none: the cache key for every such state. */
const NO_LEVELS: SignLevels = {};
/** The Queen levels of a state that holds none: the cache key for every such state. */
const NO_QUEEN: QueenLevels = {};
/** The decan levels of a state that holds none: the cache key for every such state. */
const NO_DECANS: DecanLevels = {};

/** The cache's last key: the mode and the state's arc (whether Spirit forms, which paths may be active). */
type ModeKey = `${Producing}:${BuiltArc}:${number}:${Tithe}`;

/** Each planet's Dignity factor on a route through its glyphs, absent for ×1. */
type Dignities = Readonly<Partial<Record<Planet, number>>>;

/**
 * The rates for one Dignity: Dignity rises with every credited second, so
 * only the latest is kept, and a new one replaces it rather than growing the cache.
 */
interface ByDignity {
  readonly key: string;
  readonly byMode: Partial<Record<ModeKey, HiveRates>>;
}

/**
 * Rates per hive, then per sign levels, then per Queen levels, then per decan
 * levels, then per Dignity, then per mode and arc, so a purchase of any misses and an unchanged state hits.
 */
const cache = new WeakMap<Hive, WeakMap<SignLevels, WeakMap<QueenLevels, WeakMap<DecanLevels, ByDignity>>>>();

/**
 * The hive's rates per second at speed ×1, in focus (the default) or in a
 * breather, where nothing is fixed into Tide. They depend on the layout, the
 * sign levels as they count in this hive (`rectifiedLevels`: each ruler's
 * multiplier and each element's honey bonus) and
 * the Queen row's honey multiplier and the decan levels, all immutable, so
 * the result is cached per hive, zodiac, Queen and decan object, then per
 * mode, arc and Stones made, and per Dignity (spec 14), which keeps only its
 * latest. Spirit forms only in an arc whose rules allow it
 * (`ArcRules.spirit`), and a path only from its first arc (`PathInfo.from`);
 * the arc is read from the swarm count, the unsealed planets and whether the
 * Abyss is crossed. Every source's emission is multiplied by Multiplicatio's
 * multiplier, from the Stones made (none counts as none, #54).
 */
export function hiveRates(
  state: {
    readonly hive: Hive;
    readonly zodiac?: SignLevels;
    readonly queen?: QueenLevels;
    readonly decans?: DecanLevels;
    readonly swarms: number;
    readonly unsealed: readonly Planet[];
    readonly abyssCrossed?: boolean;
    readonly stonesMade?: number;
    readonly tithe?: Tithe;
    readonly dignity?: GameState['dignity'];
  },
  mode: Producing = 'focus',
): HiveRates {
  // A rectified sign's levels count for more in this hive (#46); the same object for the same hive and levels.
  const zodiac = rectifiedLevels(state.hive, state.zodiac ?? NO_LEVELS);
  const queen = state.queen ?? NO_QUEEN;
  let byZodiac = cache.get(state.hive);
  if (!byZodiac) cache.set(state.hive, (byZodiac = new WeakMap()));
  let byQueen = byZodiac.get(zodiac);
  if (!byQueen) byZodiac.set(zodiac, (byQueen = new WeakMap()));
  let byDecans = byQueen.get(queen);
  if (!byDecans) byQueen.set(queen, (byDecans = new WeakMap()));
  const decans = state.decans ?? NO_DECANS;
  const dignity: Partial<Record<Planet, number>> = {};
  for (const planet of dignityPlanets(state)) dignity[planet] = planetDignity(state, planet).factor;
  const key = JSON.stringify(dignity);
  let byDignity = byDecans.get(decans);
  if (byDignity?.key !== key) byDecans.set(decans, (byDignity = { key, byMode: {} }));
  const { byMode } = byDignity;
  const arc = arcOf(state);
  const made = state.stonesMade ?? 0;
  const tithe = state.tithe ?? 'Light';
  return (byMode[`${mode}:${arc}:${made}:${tithe}`] ??= compute(state.hive, zodiac, queen, decans, mode === 'focus', arc, multiplicatio({ stonesMade: made }).multiplier, tithe, dignity));
}
