/**
 * The router: the hive's analytic rates, computed from the layout, the
 * sign levels, the Queen row and the decans (02-hive.md, Routing and rates; 05-zodiac.md). Pure, and cached
 * per hive, zodiac, Queen and decan levels, so it is recomputed only when one changes, never per tick.
 */
import { add, mul, sub, ZERO, type Num } from './num';
import { HEART, hexOf, keyOf, neighbours, ring, shortestChain, type CellKey, type Hex, type Hive, type Planet } from './hive';
import { CATALOGUE, TUNING, type Element, type PathName, type Qi } from './catalogue';
import { activePaths, type ActivePath } from './paths';
import { glyphAt } from './placement';
import { meetingsOf } from './meeting';
import { intoTheHeart } from './heart';
import { stepsOn } from './reach';
import { reachesTarget } from './target';
import { elementBonus, rulerMultiplier } from './zodiac';
import { queenConquest, queenMultiplier } from './queen';
import { decanFactors } from './shapes';
import type { DecanLevels, QueenLevels, SignLevels } from './state';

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
  /** Spirit qi per second arriving at the Heart. */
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
}

/** The qi passing through one cell, for the Inspector. */
export interface CellFlow {
  /** qi/s entering the cell, before its glyph acts; a source's own emission included. */
  readonly through: Num;
  /** The sources whose qi passes through the cell, in route order, each once. */
  readonly sources: readonly Hex[];
  /** The Tide/s fixed from the qi here in flow: by its own Luna or Selene, or a Selene beside it; else 0. */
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
 * A glyph's drain: `drainPerQliphah` for each sealed cell within the arc's
 * radius bordering it, capped at 1. Unmapped cells do not count. With Kaph, a
 * qliphah in the outer ring (the arc's radius) drains `1 − outer` less.
 */
function drainAt(hive: Hive, cell: Hex, outer: number): number {
  let sealed = 0;
  for (const n of neighbours(cell)) {
    if (ring(n) > hive.maxRadius || hive.cells[keyOf(n)]?.kind !== 'sealed') continue;
    sealed += ring(n) === hive.maxRadius ? outer : 1;
  }
  return Math.min(1, TUNING.conquest.drainPerQliphah * sealed);
}

/** Whether `cell` holds a glyph that fixes Tide from the routes beside it (Selene). */
const salts = (hive: Hive, cell: Hex): boolean => !!glyphAt(hive, cell)?.salts;

/**
 * The factor a walk takes at `cell` from the Zeuses around it: `amplifies` of
 * a glyph on the cell or beside it, 1 when there is none. Two Zeuses beside
 * one cell still give one factor; the walk takes it once (ADR 0004).
 */
function amplifierAt(hive: Hive, cell: Hex): number {
  let factor = 1;
  for (const n of [cell, ...neighbours(cell)]) factor = Math.max(factor, glyphAt(hive, n)?.amplifies ?? 1);
  return factor;
}

/**
 * The share of the qi of `tint` the target counts as it leaves a bordering
 * glyph: all of it for an ordinary target, any tint, raw included, or for an
 * element-locked one of its own element; `other` of any other tint (Lamed,
 * else none).
 */
function takes(hive: Hive, tint: Element | null, other: number): number {
  const at = hive.target && hive.cells[keyOf(hive.target)];
  const lock = at?.kind === 'sealed' ? at.lock : null;
  return lock === null || tint === lock ? 1 : other;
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

/** The path factors on conquest a walk reads, fixed per hive (`compute`). */
interface ConquestFactors {
  /** The share of the qi leaving a glyph beside the target that it diverts (Tzaddi raises it). */
  readonly share: number;
  /** The share of the drain diverted qi ignores (Peh). */
  readonly ignore: number;
  /** The share of its drain an outer-ring qliphah keeps (Kaph). */
  readonly outer: number;
  /** How many times diverted qi counts against the target's resistance: the Queen row's conquest multiplier and Cheth's, times Teth's for an outer-ring target. */
  readonly counts: number;
  /** The share a locked target counts of qi of another tint (Lamed). */
  readonly other: number;
}

/**
 * Walks a route from source to Heart, each glyph applying its principle once,
 * then its tint (never over Spirit), then its ruler multiplier (`ruler`, from sign levels and the
 * decans whose shapes the route passes) if it
 * is the first glyph of its planet on this walk (ADR 0004), then, at the
 * first glyph that is a Zeus or borders one, Zeus's factor, once per walk
 * however many such glyphs or Zeuses it passes (ADR 0004), and at the first
 * crystal cell, ×`crystal` (`TUNING.crystal`, more with Zain), once per walk however many it passes. In flow, each
 * Selene beside an occupied cell then fixes Salt's share of the qi leaving it,
 * once per walk (passing through her later, she fixes no more). At one of the
 * `meetings` the qi then turns Spirit, all of it. Then the glyph
 * loses its drain (none in a breather beside or on a Selene), then, beside a target that accepts its tint, diverting its share of
 * what is left. With Peh the diverted share ignores a share `ignore` of the
 * drain: of L qi/s leaving a glyph, s·L·(1 − d·(1 − ignore)) is diverted and
 * (1 − s)·L·(1 − d) flows on. A glyph with a `conquest` factor (Ares)
 * counts its diverted qi that many times against resistance, and so does a
 * target in the outer ring by `counts` (Teth), and any target by the Queen
 * row's conquest multiplier, also in `counts`; a locked target counts qi of
 * another tint by `other` (Lamed, else it takes none). What flows on is the
 * same, so honey is too. With Kaph, outer-ring qliphoth drain `outer` of
 * their share.
 * `passing` is told, for each occupied cell, the qi/s entering it, the Tide/s
 * fixed from the qi there, its drain, the qi/s it diverts and the Spirit qi/s
 * flowing on from it.
 */
function flowAlong(
  hive: Hive,
  cells: readonly Hex[],
  emitted: Num,
  fixing: boolean,
  ruler: (planet: Planet) => number,
  conquest: ConquestFactors,
  meetings: ReadonlySet<CellKey>,
  crystal: number,
  passing: (cell: CellKey, entering: Num, fixed: Num, drain: number, diverted: Num, spirit: Num) => void,
) {
  let qi: Qi = { rate: emitted, tint: null, fixed: ZERO };
  const tints: (Element | null)[] = [];
  /** The planets whose multiplier this walk has already taken. */
  const ruled = new Set<Planet>();
  /** The Selenes that have already fixed their share of this walk. */
  const salted = new Set<CellKey>();
  /** Whether this walk has already taken Zeus's factor. */
  let amplified = false;
  /** Whether this walk has already taken a crystal's factor. */
  let crystalled = false;
  const crystals = new Set(hive.crystals);
  for (const c of cells) {
    const content = hive.contents[keyOf(c)];
    const entering = qi.rate;
    const before = qi.fixed;
    let drain = 0;
    let diverted = ZERO;
    if (content?.kind === 'glyph') {
      const info = CATALOGUE[content.variety];
      // A Selene the walk already passed beside has fixed its share; passing through, she fixes no more.
      qi = info.step(qi, fixing && !salted.has(keyOf(c)));
      if (info.salts) salted.add(keyOf(c));
      // Spirit is never tinted again.
      if (info.tint && qi.tint !== 'Spirit') qi = { ...qi, tint: info.tint };
      // Salt has already fixed its Tide from the qi entering Luna; only what leaves is multiplied.
      if (!ruled.has(info.planet)) {
        ruled.add(info.planet);
        const multiplier = ruler(info.planet);
        if (multiplier !== 1) qi = { ...qi, rate: mul(qi.rate, multiplier) };
      }
      // Zeus is a geometry factor: the layout alone decides it, once per walk.
      const factor = amplified ? 1 : amplifierAt(hive, c);
      if (factor !== 1) {
        amplified = true;
        qi = { ...qi, rate: mul(qi.rate, factor) };
      }
    }
    // A crystal is a layout factor on its cell, whatever occupies it now: once per walk (ADR 0004).
    if (content && !crystalled && crystals.has(keyOf(c))) {
      crystalled = true;
      qi = { ...qi, rate: mul(qi.rate, crystal) };
    }
    // Each Selene beside the cell fixes Salt's share of the qi leaving it, once per walk, in flow only.
    if (content && fixing) {
      for (const n of neighbours(c)) {
        if (salted.has(keyOf(n)) || !salts(hive, n)) continue;
        salted.add(keyOf(n));
        qi = { ...qi, rate: mul(qi.rate, 1 - TUNING.salt), fixed: add(qi.fixed, mul(qi.rate, TUNING.salt)) };
      }
    }
    // All the qi leaving a meeting is Spirit, before it is drained or diverted.
    if (meetings.has(keyOf(c))) qi = { ...qi, tint: 'Spirit' };
    if (content?.kind === 'glyph') {
      // In a breather a Selene spares herself and the glyphs beside her their drain.
      drain = !fixing && [c, ...neighbours(c)].some((n) => salts(hive, n)) ? 0 : drainAt(hive, c, conquest.outer);
      const leaving = qi.rate;
      const taken = reachesTarget(hive, c) ? takes(hive, qi.tint, conquest.other) : 0;
      if (taken > 0) {
        const { share, ignore, counts } = conquest;
        // Ares and Teth count what is diverted more against resistance, Lamed less; the route loses only the qi itself.
        diverted = mul(leaving, share * (1 - drain * (1 - ignore)) * (CATALOGUE[content.variety].conquest ?? 1) * counts * taken);
        qi = { ...qi, rate: mul(leaving, (1 - share) * (1 - drain)) };
      } else if (drain > 0) qi = { ...qi, rate: mul(leaving, 1 - drain) };
    }
    if (content) passing(keyOf(c), entering, sub(qi.fixed, before), drain, diverted, qi.tint === 'Spirit' ? qi.rate : ZERO);
    tints.push(qi.tint);
  }
  return { qi, tints };
}

/**
 * Arriving qi becomes honey at ×its element's triplicity bonus (raw qi counts
 * as Fire) and ×the Queen row's honey multiplier: both only at the Heart (ADR 0001).
 */
const honeyOf = (qi: Qi, zodiac: SignLevels, queen: number): Num => mul(qi.rate, elementBonus(zodiac, qi.tint ?? 'Fire') * queen);

function compute(hive: Hive, zodiac: SignLevels, queenLevels: QueenLevels, decans: DecanLevels, fixing: boolean): HiveRates {
  const queen = queenMultiplier(queenLevels);
  // A planet's decans whose shapes the route passes sum into one factor beside its signs' (ADR 0004).
  const decanFactor = decanFactors(hive, decans);
  const paths = activePaths(hive);
  /** A path's strength, 0 while inactive, so `base × strengthOf` is its effect. */
  const strengthOf = (name: PathName) => paths.find((p) => p.path === name)?.strength ?? 0;
  // Ayin: Sol emission +50% × strength, hive-wide, for every source it boosts.
  const ayinBoost = 1 + TUNING.paths.Ayin * strengthOf('Ayin');
  // Yod: every source emits +10% × strength for each ring it lies from the Heart, a layout factor.
  const yod = TUNING.paths.Yod * strengthOf('Yod');
  // Tzaddi: diversion +10 points × strength. Peh: diverted qi ignores this share of the drain.
  const conquest: ConquestFactors = {
    share: TUNING.conquest.divertShare + (TUNING.paths.Tzaddi / 100) * strengthOf('Tzaddi'),
    ignore: Math.min(1, TUNING.paths.Peh * strengthOf('Peh')),
    // Kaph: the share of its drain an outer-ring qliphah keeps, never below none.
    outer: Math.max(0, 1 - TUNING.paths.Kaph * strengthOf('Kaph')),
    // Teth: qi diverted into a target in the outer ring counts +50% × strength against its resistance.
    // The Queen row's conquest multiplier and Cheth's +25% × strength apply to every target, and to nothing that reaches the Heart.
    counts: (hive.target && ring(hive.target) === hive.maxRadius ? 1 + TUNING.paths.Teth * strengthOf('Teth') : 1) * (1 + TUNING.paths.Cheth * strengthOf('Cheth')) * queenConquest(queenLevels),
    // Lamed: a locked target counts this share of qi of another tint.
    other: Math.min(1, TUNING.paths.Lamed * strengthOf('Lamed')),
  };
  // Zain: a crystal's factor +0.5 × strength.
  const crystal = TUNING.crystal + TUNING.paths.Zain * strengthOf('Zain');
  let honey = ZERO;
  let spirit = ZERO;
  let tide = ZERO;
  const byCell: Record<CellKey, { through: Num; sources: Hex[]; fixed: Num; drain: number; diverted: Num; meeting: boolean; spirit: Num }> = {};
  let diverting = ZERO;
  const bySource: Record<CellKey, Num> = {};
  // Every walk is found first, so the meetings are read from all of them in one pass.
  const routes: Route[] = [];
  const walks: Walk[] = [];
  const stranded: { source: Hex; emitted: Num }[] = [];
  for (const [k, content] of Object.entries(hive.contents)) {
    if (content.kind !== 'glyph') continue;
    const { emits: base, ayin } = CATALOGUE[content.variety];
    if (base === undefined) continue;
    const source = hexOf(k);
    const emitted = mul(ayin ? mul(base, ayinBoost) : base, 1 + yod * ring(source));
    const cells = pulledRoute(hive, source) ?? route(hive, source);
    bySource[k] = ZERO;
    // A stranded source makes nothing (ADR-0001), unless Nun decays its qi into a route.
    if (!cells) stranded.push({ source, emitted });
    else walks.push({ source, cells, emitted, route: routes.length });
    routes.push({ source, cells, tints: null });
  }
  // Nun: a share of each stranded source's raw emission enters the nearest
  // route cell and flows on to the Heart from there, through every glyph it
  // meets, as a walk of its own: each planet's multiplier at its first glyph on that stretch.
  const decay = TUNING.paths.Nun * strengthOf('Nun');
  if (decay > 0) {
    for (const { source, emitted } of stranded) {
      const into = nearestRouteTail(routes, source);
      if (into) walks.push({ source, cells: into, emitted: mul(emitted, decay), route: null });
    }
  }
  const meetings = meetingsOf(hive, walks);
  // Runs each walk's qi to the Heart, banking its honey, Spirit and Tide; a source's own route keeps its tints.
  for (const { source, cells, emitted, route: at } of walks) {
    const passing = (k: CellKey, entering: Num, fixed: Num, drain: number, diverted: Num, leaving: Num) => {
      const cell = (byCell[k] ??= { through: ZERO, sources: [], fixed: ZERO, drain, diverted: ZERO, meeting: meetings.has(k), spirit: ZERO });
      cell.through = add(cell.through, entering);
      cell.fixed = add(cell.fixed, fixed);
      cell.diverted = add(cell.diverted, diverted);
      cell.spirit = add(cell.spirit, leaving);
      diverting = add(diverting, diverted);
      if (!cell.sources.some((s) => keyOf(s) === keyOf(source))) cell.sources.push(source);
    };
    const ruler = (planet: Planet) => rulerMultiplier(zodiac, planet) * decanFactor(planet, cells);
    const { qi, tints } = intoTheHeart(hive, cells, flowAlong(hive, cells, emitted, fixing, ruler, conquest, meetings, crystal, passing));
    const made = honeyOf(qi, zodiac, queen);
    bySource[keyOf(source)] = add(bySource[keyOf(source)] ?? ZERO, made);
    honey = add(honey, made);
    if (qi.tint === 'Spirit') spirit = add(spirit, qi.rate);
    tide = add(tide, qi.fixed);
    if (at !== null) routes[at] = { source, cells, tints };
  }
  if (!hive.target) return { honey, spirit, tide, diversion: {}, forgone: ZERO, routes, paths, byCell, bySource };
  // What the target costs: the same layout's honey without it.
  const untargeted = compute({ ...hive, target: null }, zodiac, queenLevels, decans, fixing).honey;
  const diversion = { [keyOf(hive.target)]: diverting };
  return { honey, spirit, tide, diversion, forgone: sub(untargeted, honey), routes, paths, byCell, bySource };
}

/** One walk of qi to the Heart: a source's route, or a stretch Nun decays stranded qi into (`route` null). */
interface Walk {
  readonly source: Hex;
  readonly cells: readonly Hex[];
  readonly emitted: Num;
  /** The index of the source's own route in `routes`, whose tints this walk gives; null for a Nun stretch. */
  readonly route: number | null;
}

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

/** Whether the hive is producing in flow or in a breather; Salt fixes Tide only in flow. */
export type Producing = 'flow' | 'breather';

/** The sign levels of a state that holds none: the cache key for every such state. */
const NO_LEVELS: SignLevels = {};
/** The Queen levels of a state that holds none: the cache key for every such state. */
const NO_QUEEN: QueenLevels = {};
/** The decan levels of a state that holds none: the cache key for every such state. */
const NO_DECANS: DecanLevels = {};

/**
 * Rates per hive, then per sign levels, then per Queen levels, then per decan
 * levels, so a purchase of any misses and an unchanged state hits.
 */
const cache = new WeakMap<Hive, WeakMap<SignLevels, WeakMap<QueenLevels, WeakMap<DecanLevels, Partial<Record<Producing, HiveRates>>>>>>();

/**
 * The hive's rates per second at speed ×1, in flow (the default) or in a
 * breather, where nothing is fixed into Tide. They depend on the layout, the
 * sign levels (each ruler's multiplier and each element's honey bonus) and
 * the Queen row's honey multiplier and the decan levels, all immutable, so
 * the result is cached per hive, zodiac, Queen and decan object.
 */
export function hiveRates(
  state: { readonly hive: Hive; readonly zodiac?: SignLevels; readonly queen?: QueenLevels; readonly decans?: DecanLevels },
  mode: Producing = 'flow',
): HiveRates {
  const zodiac = state.zodiac ?? NO_LEVELS;
  const queen = state.queen ?? NO_QUEEN;
  let byZodiac = cache.get(state.hive);
  if (!byZodiac) cache.set(state.hive, (byZodiac = new WeakMap()));
  let byQueen = byZodiac.get(zodiac);
  if (!byQueen) byZodiac.set(zodiac, (byQueen = new WeakMap()));
  let byDecans = byQueen.get(queen);
  if (!byDecans) byQueen.set(queen, (byDecans = new WeakMap()));
  const decans = state.decans ?? NO_DECANS;
  let byMode = byDecans.get(decans);
  if (!byMode) byDecans.set(decans, (byMode = {}));
  return (byMode[mode] ??= compute(state.hive, zodiac, queen, decans, mode === 'flow'));
}
