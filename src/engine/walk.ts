/**
 * The route walk: one walk of qi from a source to the Heart, each glyph on
 * it applying its principle, tint, ruler, Zeus, crystal, Selene, meeting,
 * drain and diversion in turn (02-hive.md, Routing and rates). The router
 * (routing.ts) finds the walks and sums them.
 */
import { add, div, gt, mul, sub, toNumber, ZERO, type Num } from './num';
import { hexOf, keyOf, neighbours, ring, type CellKey, type Hex, type Hive, type Planet } from './hive';
import { CATALOGUE, TUNING, type Element, type Qi } from './catalogue';
import { glyphAt } from './placement';
import { reachesTarget } from './target';
import { MALKUTH_RING } from './paths';
import { signsOn, type SignEffects } from './modality';

/**
 * A glyph's drain: `drainPerQliphah` for each sealed cell within the arc's
 * radius bordering it, capped at 1. Unmapped cells do not count. With Kaph, a
 * qliphah in the outer ring (the arc's radius) drains `1 − outer` less.
 */
export function drainAt(hive: Hive, cell: Hex, outer = 1): number {
  let sealed = 0;
  for (const n of neighbours(cell)) {
    if (ring(n) > hive.maxRadius || hive.cells[keyOf(n)]?.kind !== 'sealed') continue;
    sealed += ring(n) === hive.maxRadius ? outer : 1;
  }
  return Math.min(1, TUNING.conquest.drainPerQliphah * sealed);
}

/** Whether `cell` holds a glyph that fixes Tide from the routes beside it (Selene). */
const salts = (hive: Hive, cell: Hex): boolean => !!glyphAt(hive, cell)?.salts;

/** Each hive's amplifier factors, keyed by cell: computed once per hive, which is immutable. */
const amplifiers = new WeakMap<Hive, ReadonlyMap<CellKey, number>>();

/**
 * The factor a walk takes at `cell` from the amplifying glyphs around it:
 * `amplifies` of a glyph within its reach (`amplifiesWithin`: Zeus on the cell
 * or beside it, Marduk up to two cells away), 1 when there is none. Two of
 * them still give one factor; the walk takes it once (ADR 0004).
 */
function amplifierAt(hive: Hive, cell: Hex): number {
  let factors = amplifiers.get(hive);
  if (!factors) {
    const found = new Map<CellKey, number>();
    for (const [k, content] of Object.entries(hive.contents)) {
      const info = content.kind === 'glyph' ? CATALOGUE[content.variety] : null;
      if (!info?.amplifies) continue;
      // The cells within reach: the glyph's own, then each step outward.
      let reached = [hexOf(k)];
      const within = new Map<CellKey, Hex>([[k, hexOf(k)]]);
      for (let step = 0; step < (info.amplifiesWithin ?? 1); step++) {
        reached = reached.flatMap(neighbours).filter((n) => !within.has(keyOf(n)));
        for (const n of reached) within.set(keyOf(n), n);
      }
      for (const at of within.keys()) found.set(at, Math.max(found.get(at) ?? 1, info.amplifies));
    }
    factors = found;
    amplifiers.set(hive, factors);
  }
  return factors.get(keyOf(cell)) ?? 1;
}

/**
 * The share of the qi of `tint` the target counts as it leaves a bordering
 * glyph: all of it for an ordinary target, any tint, raw included, or for an
 * element-locked one of its own element; `other` of any other tint (Lamed,
 * else none). A Spirit-locked target (the Supernals sanctum) takes no other
 * qi, Lamed or not.
 */
function takes(hive: Hive, tint: Element | null, other: number): number {
  const at = hive.target && hive.cells[keyOf(hive.target)];
  const lock = at?.kind === 'sealed' ? at.lock : null;
  return lock === null || tint === lock ? 1 : lock === 'Spirit' ? 0 : other;
}

/** The path factors on conquest a walk reads, fixed per hive (`compute`). */
export interface ConquestFactors {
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
 * A factor a walk's qi rate took at one step, for the honey breakdown
 * (spec 12): a glyph's principle, Zeus's, a crystal's, a Selene's Salt
 * beside the route, the drain, the share diverted into the target, or a
 * sign's by its modality (#207): cardinal qi added, fixed, mutable.
 */
export type WalkFactor = 'Sulphur' | 'Salt' | 'Mercury' | 'Zeus' | 'crystal' | 'cardinal' | 'fixed' | 'mutable' | 'drain' | 'diverted';

/** What every walk in one computation of a hive's rates shares. */
export interface WalkContext {
  readonly hive: Hive;
  /** Whether Salt fixes Tide: in focus, not in a breather. */
  readonly fixing: boolean;
  readonly conquest: ConquestFactors;
  /** The cells where the qi turns Spirit: the meetings (`meetingsOf`), widened by Tzedek (`widened`); empty where no Spirit forms. */
  readonly meetings: ReadonlySet<CellKey>;
  /** A crystal's factor: `TUNING.crystal`, more with Zain. */
  readonly crystal: number;
  /** The share of its drain qi leaving a crystal cell keeps: 1, less with Beth. */
  readonly crystalDrain: number;
  /** The factor on the Tide/s Salt fixes at each cell, from the same qi: 1, more with Tav. */
  readonly tideFixed: number;
  /** The share of its drain qi leaving a ring-5 glyph keeps: 1, less with Qoph. */
  readonly rimDrain: number;
  /** What a crystal's factor gains for each further occupied crystal cell on the walk: 0, more with Daleth. */
  readonly crystalEach: number;
  /** What Zeus's factor gains: 0, more with Vav. */
  readonly zeusBonus: number;
  /** What the sign levels, as they count in this hive, do to each element's qi (`signEffects`, #207). */
  readonly signs: SignEffects;
}

/**
 * Walks a route from source to Heart, in the shared `context`, each glyph applying its principle once,
 * then its tint (never over Spirit), then the signs of that element by modality (`signs`, #207): a
 * mutable sign of the tint replaced takes its factor once per walk, a cardinal sign adds its share of
 * the emitted qi, and a fixed sign multiplies where the walk first takes that tint; then its ruler
 * multiplier (`ruler`, from the decans whose shapes the route passes, rectification and Dignity) if it
 * is the first glyph of its planet on this walk (ADR 0004), then, at the
 * first glyph that is a Zeus or borders one, or lies within two cells of a Marduk, Zeus's factor, once per walk
 * however many such glyphs or Zeuses it passes (ADR 0004), and at the first
 * crystal cell, ×`crystal` (`TUNING.crystal`, more with Zain, and with Daleth `crystalEach` more for each further
 * occupied crystal cell the walk passes), once per walk however many it passes. With Vav, Zeus's factor is
 * `zeusBonus` more. In focus, each
 * Selene beside an occupied cell then fixes Salt's share of the qi leaving it,
 * once per walk (passing through her later, she fixes no more). At one of the
 * `meetings` the qi then turns Spirit, all of it. Then the glyph
 * loses its drain (none in a breather beside or on a Selene; less for an element with a mutable sign), then, beside a target that accepts its tint, diverting its share of
 * what is left. With Peh the diverted share ignores a share `ignore` of the
 * drain: of L qi/s leaving a glyph, s·L·(1 − d·(1 − ignore)) is diverted and
 * (1 − s)·L·(1 − d) flows on. A glyph with a `conquest` factor (Ares)
 * counts its diverted qi that many times against resistance, and so does a
 * target in the outer ring by `counts` (Teth), and any target by the Queen
 * row's conquest multiplier, also in `counts`; a locked target counts qi of
 * another tint by `other` (Lamed, else it takes none). What flows on is the
 * same, so honey is too. With Kaph, outer-ring qliphoth drain `outer` of
 * their share, with Beth a crystal cell's glyph `crystalDrain` of its own,
 * and with Qoph a ring-5 glyph `rimDrain` of its own. With Tav the Tide fixed
 * at each cell counts `tideFixed` times, from the same qi.
 * `passing` is told, for each occupied cell, the qi/s entering it, the Tide/s
 * fixed from the qi there, its drain, the qi/s it diverts and the Spirit qi/s
 * flowing on from it. `note`, if given, is told each factor the qi's rate
 * takes on the way, but for the ruler's, which `ruler` is asked for; it
 * changes nothing.
 */
export function flowAlong(
  { hive, fixing, conquest, meetings, crystal, crystalDrain, crystalEach, zeusBonus, tideFixed, rimDrain, signs }: WalkContext,
  cells: readonly Hex[],
  emitted: Num,
  ruler: (planet: Planet) => number,
  passing: (cell: CellKey, entering: Num, fixed: Num, drain: number, diverted: Num, spirit: Num) => void,
  note: (factor: WalkFactor, ratio: number) => void = () => {},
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
  // Daleth: the one crystal factor this walk takes counts every further occupied crystal cell on it.
  const crystalCells = crystalEach === 0 ? 0 : cells.filter((c) => crystals.has(keyOf(c)) && !!hive.contents[keyOf(c)]).length;
  const crystalFactor = crystal + crystalEach * Math.max(0, crystalCells - 1);
  /** The elements this walk's qi has been tinted, for fixed signs, and those whose mutable sign has kept its worth. */
  const tinted = new Set<Element>();
  const kept = new Set<Element>();
  /** A mutable sign's factor, once per walk, as another tint replaces its element's. */
  const retinted = (from: Element | null) => {
    const by = from === qi.tint ? undefined : signsOn(signs, from);
    if (!by || by.keeps === 1 || kept.has(from!)) return;
    kept.add(from!);
    qi = { ...qi, rate: mul(qi.rate, by.keeps) };
    note('mutable', by.keeps);
  };
  for (const c of cells) {
    const content = hive.contents[keyOf(c)];
    const entering = qi.rate;
    const before = qi.fixed;
    let drain = 0;
    let diverted = ZERO;
    if (content?.kind === 'glyph') {
      const info = CATALOGUE[content.variety];
      // A Selene the walk already passed beside has fixed its share; passing through, she fixes no more.
      const stepping = qi.rate;
      qi = info.step(qi, fixing && !salted.has(keyOf(c)));
      if (gt(stepping, 0)) note(info.principle, toNumber(div(qi.rate, stepping)));
      if (info.salts) salted.add(keyOf(c));
      // Spirit is never tinted again.
      if (info.tint && qi.tint !== 'Spirit') {
        const from = qi.tint;
        qi = { ...qi, tint: info.tint };
        retinted(from);
        const by = signsOn(signs, info.tint);
        // Cardinal: the glyph adds qi of its own, a share of what the walk emitted.
        if (by && by.generates > 0 && gt(qi.rate, 0)) {
          const added = mul(emitted, by.generates);
          note('cardinal', toNumber(div(add(qi.rate, added), qi.rate)));
          qi = { ...qi, rate: add(qi.rate, added) };
        }
        // Fixed: the element's qi is multiplied once per route, where the walk first takes its tint.
        if (!tinted.has(info.tint)) {
          tinted.add(info.tint);
          if (by && by.multiplies !== 1) {
            qi = { ...qi, rate: mul(qi.rate, by.multiplies) };
            note('fixed', by.multiplies);
          }
        }
      }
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
        qi = { ...qi, rate: mul(qi.rate, factor + zeusBonus) };
        note('Zeus', factor + zeusBonus);
      }
    }
    // A crystal is a layout factor on its cell, whatever occupies it now: once per walk (ADR 0004).
    if (content && !crystalled && crystals.has(keyOf(c))) {
      crystalled = true;
      qi = { ...qi, rate: mul(qi.rate, crystalFactor) };
      note('crystal', crystalFactor);
    }
    // Each Selene beside the cell fixes Salt's share of the qi leaving it, once per walk, in focus only.
    if (content && fixing) {
      for (const n of neighbours(c)) {
        if (salted.has(keyOf(n)) || !salts(hive, n)) continue;
        salted.add(keyOf(n));
        qi = { ...qi, rate: mul(qi.rate, 1 - TUNING.salt), fixed: add(qi.fixed, mul(qi.rate, TUNING.salt)) };
        note('Salt', 1 - TUNING.salt);
      }
    }
    // Tav: the Tide fixed at this cell, by Luna's step or a Selene beside it, counts `tideFixed` times; the qi flowing on is unchanged.
    if (tideFixed !== 1 && qi.fixed.gt(before)) qi = { ...qi, fixed: add(before, mul(sub(qi.fixed, before), tideFixed)) };
    // All the qi leaving a meeting is Spirit, before it is drained or diverted.
    if (meetings.has(keyOf(c))) {
      const from = qi.tint;
      qi = { ...qi, tint: 'Spirit' };
      retinted(from);
    }
    if (content?.kind === 'glyph') {
      // In a breather a Selene spares herself and the glyphs beside her their drain.
      drain = !fixing && [c, ...neighbours(c)].some((n) => salts(hive, n)) ? 0 : drainAt(hive, c, conquest.outer);
      // Beth: qi leaving a crystal cell keeps only `crystalDrain` of the drain.
      if (crystals.has(keyOf(c))) drain *= crystalDrain;
      // Qoph: qi leaving a ring-5 glyph keeps only `rimDrain` of the drain.
      if (ring(c) === MALKUTH_RING) drain *= rimDrain;
      // A mutable sign: its element's qi is drained less.
      drain *= signsOn(signs, qi.tint)?.drained ?? 1;
      const leaving = qi.rate;
      const taken = reachesTarget(hive, c) ? takes(hive, qi.tint, conquest.other) : 0;
      if (taken > 0) {
        const { share, ignore, counts } = conquest;
        // Ares and Teth count what is diverted more against resistance, Lamed less; the route loses only the qi itself.
        diverted = mul(leaving, share * (1 - drain * (1 - ignore)) * (CATALOGUE[content.variety].conquest ?? 1) * counts * taken);
        qi = { ...qi, rate: mul(leaving, (1 - share) * (1 - drain)) };
        note('diverted', 1 - share);
        note('drain', 1 - drain);
      } else if (drain > 0) {
        qi = { ...qi, rate: mul(leaving, 1 - drain) };
        note('drain', 1 - drain);
      }
    }
    if (content) passing(keyOf(c), entering, sub(qi.fixed, before), drain, diverted, qi.tint === 'Spirit' ? qi.rate : ZERO);
    tints.push(qi.tint);
  }
  return { qi, tints };
}
