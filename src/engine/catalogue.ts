/**
 * The variety catalogue. Its numbers come from TUNING (tuning.ts), which every
 * number the pace runner may tune lives in; it is re-exported here.
 */
import { add, D, mul, type Num } from './num';
import type { Planet, SanctumHolder, Variety } from './hive';
import type { ShellPlanet } from './shells';
import { TUNING } from './tuning';

export { TUNING };

/** The four macro stages of the game. */
export type Arc = 'Nigredo' | 'Albedo' | 'Citrinitas' | 'Rubedo';

/** The arcs built so far: those `arcOf` can return, and every arc-keyed value covers. */
export type BuiltArc = Arc;

/**
 * One arc's resistance table (ADR 0005): an ordinary qliphah's resistance in
 * each ring (rings[0] is ring 1), and each sanctum's as a multiple of its
 * ring's.
 */
export interface ResistanceTable {
  readonly rings: readonly number[];
  /** Each sanctum's multiple of its ring's resistance; the Supernals' of ring 4's (Citrinitas only). */
  readonly sanctums: Readonly<Partial<Record<SanctumHolder, number>>>;
  /** Each averse shell's multiple of ring 4's resistance (Citrinitas only, #35), rising in the order of the spheres. */
  readonly shells?: Readonly<Record<ShellPlanet, number>>;
}

/** The six Nigredo paths, the five Albedo ones, the Citrinitas ones and the Rubedo ones, by the name of their Hebrew letter. */
export type PathName = 'Samekh' | 'Ayin' | 'Nun' | 'Resh' | 'Tzaddi' | 'Peh' | 'Teth' | 'Lamed' | 'Yod' | 'Kaph' | 'Mem' | 'Zain' | 'Cheth' | 'Beth' | 'Gimel' | 'Aleph' | 'Daleth' | 'Heh' | 'Vav' | 'Tav' | 'Shin' | 'Qoph';

/**
 * The three sephiroth on the Tree that are not planets, each anchored on the
 * hive (spec 08, The nine paths): Kether is the Heart, Chokmah the Supernals
 * cell, Malkuth ring 5. Names for the engine only: copy calls them the Heart,
 * the Supernals and ring 5 (`ANCHOR_LABEL`).
 */
export type Anchor = 'Kether' | 'Chokmah' | 'Malkuth';

/** One end of a path: a planet, or an anchor. */
export type PathEnd = Planet | Anchor;

/** How copy names each anchor, as a path's end: `ב Beth · Heart–♄ · Magician`. */
export const ANCHOR_LABEL: Readonly<Record<Anchor, string>> = { Kether: 'Heart', Chokmah: 'Supernals', Malkuth: 'ring 5' };

/** Whether a path's end is an anchor rather than a planet. */
export const isAnchor = (end: PathEnd): end is Anchor => end === 'Kether' || end === 'Chokmah' || end === 'Malkuth';

export interface PathInfo {
  /** The two ends the path joins: planets, or an anchor and a planet. */
  readonly ends: readonly [PathEnd, PathEnd];
  /** The first arc in which the path can be active; absent, any arc. */
  readonly from?: BuiltArc;
  readonly letter: string;
  readonly trump: string;
  /** Its one-sentence effect, the base number written in. */
  readonly effect: string;
  /** The base number, from TUNING.paths. */
  readonly base: number;
}

/** A share as a whole percentage: 0.5 → `50%`. */
export const percent = (share: number): string => `${Math.round(share * 100)}%`;

/** The paths, in the order they are reported (mechanics-nigredo.md, Paths). */
export const PATHS: Readonly<Record<PathName, PathInfo>> = {
  Samekh: {
    ends: ['Sun', 'Moon'],
    letter: 'ס',
    trump: 'Temperance',
    effect: `Tide releases ×${TUNING.paths.Samekh}`,
    base: TUNING.paths.Samekh,
  },
  Ayin: {
    ends: ['Sun', 'Mercury'],
    letter: 'ע',
    trump: 'Devil',
    effect: `Sol emission +${percent(TUNING.paths.Ayin)}`,
    base: TUNING.paths.Ayin,
  },
  Nun: {
    ends: ['Sun', 'Venus'],
    letter: 'נ',
    trump: 'Death',
    effect: `Stranded qi decays into the nearest route at ${percent(TUNING.paths.Nun)}`,
    base: TUNING.paths.Nun,
  },
  Resh: {
    ends: ['Mercury', 'Moon'],
    letter: 'ר',
    trump: 'Sun',
    effect: `Breather length +${percent(TUNING.paths.Resh)}`,
    base: TUNING.paths.Resh,
  },
  Tzaddi: {
    ends: ['Venus', 'Moon'],
    letter: 'צ',
    trump: 'Star',
    effect: `Conquest diversion +${TUNING.paths.Tzaddi} points`,
    base: TUNING.paths.Tzaddi,
  },
  // Peh's base (1, the whole drain ignored) is written as "ignores its drain".
  Peh: {
    ends: ['Mercury', 'Venus'],
    letter: 'פ',
    trump: 'Tower',
    effect: 'Qi entering a qliphah ignores its drain',
    base: TUNING.paths.Peh,
  },
  // The five Albedo paths (mechanics-albedo.md, Paths): conquest on ♂'s, reach and rings on ♃'s.
  Teth: {
    ends: ['Jupiter', 'Mars'],
    letter: 'ט',
    trump: 'Strength',
    effect: `Qi diverted into the outer ring counts +${percent(TUNING.paths.Teth)}`,
    base: TUNING.paths.Teth,
  },
  Lamed: {
    ends: ['Mars', 'Sun'],
    letter: 'ל',
    trump: 'Justice',
    effect: `Locked qliphoth take other qi at ${percent(TUNING.paths.Lamed)}`,
    base: TUNING.paths.Lamed,
  },
  Yod: {
    ends: ['Jupiter', 'Sun'],
    letter: 'י',
    trump: 'Hermit',
    effect: `Sources emit +${percent(TUNING.paths.Yod)} per ring from the Heart`,
    base: TUNING.paths.Yod,
  },
  Kaph: {
    ends: ['Jupiter', 'Venus'],
    letter: 'כ',
    trump: 'Wheel of Fortune',
    effect: `Qliphoth in the outer ring drain ${percent(TUNING.paths.Kaph)} less`,
    base: TUNING.paths.Kaph,
  },
  Mem: {
    ends: ['Mars', 'Mercury'],
    letter: 'מ',
    trump: 'Hanged Man',
    effect: `A conquest weakens each qliphah beside it by ${percent(TUNING.paths.Mem)}`,
    base: TUNING.paths.Mem,
  },
  // The Citrinitas paths joining ♄ (mechanics-citrinitas.md, Paths): crystals on ☉'s, conquest on ♂'s.
  Zain: {
    ends: ['Saturn', 'Sun'],
    letter: 'ז',
    trump: 'Lovers',
    effect: `A crystal’s factor +${TUNING.paths.Zain}`,
    base: TUNING.paths.Zain,
  },
  Cheth: {
    ends: ['Saturn', 'Mars'],
    letter: 'ח',
    trump: 'Chariot',
    effect: `Qi diverted counts +${percent(TUNING.paths.Cheth)} against resistance`,
    base: TUNING.paths.Cheth,
  },
  // The Rubedo paths joining Kether, the Heart (mechanics-rubedo.md, Paths): crystals on ♄'s, Spirit at the Heart on ☉'s.
  Beth: {
    ends: ['Kether', 'Saturn'],
    from: 'Rubedo',
    letter: 'ב',
    trump: 'Magician',
    effect: `Qi leaving a crystal is drained ${percent(TUNING.paths.Beth)} less`,
    base: TUNING.paths.Beth,
  },
  Gimel: {
    ends: ['Kether', 'Sun'],
    from: 'Rubedo',
    letter: 'ג',
    trump: 'High Priestess',
    effect: `Spirit reaching the Heart +${percent(TUNING.paths.Gimel)}`,
    base: TUNING.paths.Gimel,
  },
  // The Rubedo paths joining Chokmah, a glyph on the Supernals cell (mechanics-rubedo.md, Paths): the Stone on
  // Aleph's, crystals on ♄'s, emission on ☉'s, Zeus's ring on ♃'s.
  Aleph: {
    ends: ['Kether', 'Chokmah'],
    from: 'Rubedo',
    letter: 'א',
    trump: 'Fool',
    effect: `The Stone fills +${percent(TUNING.paths.Aleph)}`,
    base: TUNING.paths.Aleph,
  },
  Daleth: {
    ends: ['Chokmah', 'Saturn'],
    from: 'Rubedo',
    letter: 'ד',
    trump: 'Empress',
    effect: `A crystal’s factor +${TUNING.paths.Daleth} per further crystal`,
    base: TUNING.paths.Daleth,
  },
  Heh: {
    ends: ['Chokmah', 'Sun'],
    from: 'Rubedo',
    letter: 'ה',
    trump: 'Emperor',
    effect: `Sources emit +${percent(TUNING.paths.Heh)}`,
    base: TUNING.paths.Heh,
  },
  Vav: {
    ends: ['Chokmah', 'Jupiter'],
    from: 'Rubedo',
    letter: 'ו',
    trump: 'Hierophant',
    effect: `Zeus’s factor +${TUNING.paths.Vav}`,
    base: TUNING.paths.Vav,
  },
  // The Rubedo paths to Malkuth, ring 5 (mechanics-rubedo.md, Paths): Tide on ☽'s, conquest on ring 5 on ☿'s, drain on ♀'s.
  Tav: {
    ends: ['Moon', 'Malkuth'],
    from: 'Rubedo',
    letter: 'ת',
    trump: 'Universe',
    effect: `Tide fixed +${percent(TUNING.paths.Tav)}`,
    base: TUNING.paths.Tav,
  },
  Shin: {
    ends: ['Mercury', 'Malkuth'],
    from: 'Rubedo',
    letter: 'ש',
    trump: 'Judgement',
    effect: `Qi diverted into ring 5 counts +${percent(TUNING.paths.Shin)}`,
    base: TUNING.paths.Shin,
  },
  Qoph: {
    ends: ['Venus', 'Malkuth'],
    from: 'Rubedo',
    letter: 'ק',
    trump: 'Moon',
    effect: `Qi leaving a ring-5 glyph is drained ${percent(TUNING.paths.Qoph)} less`,
    base: TUNING.paths.Qoph,
  },
};

/** Whether `x` names a path. */
export const isPath = (x: unknown): x is PathName => typeof x === 'string' && Object.hasOwn(PATHS, x);

/** The four elements a glyph may tint qi with. No glyph tints qi Spirit. */
export type TintElement = 'Fire' | 'Water' | 'Air' | 'Earth';

/** The kind of a portion of qi: one of the four, or Spirit (🜀), which forms only at a meeting. */
export type Element = TintElement | 'Spirit';

/** The four elements whose meeting makes Spirit. */
export const FOUR_ELEMENTS: readonly TintElement[] = ['Fire', 'Water', 'Air', 'Earth'];

export type Principle = 'Sulphur' | 'Salt' | 'Mercury';

/**
 * Qi on its way along a route; each glyph's step passes it on. Later
 * principles may extend this packet.
 */
export interface Qi {
  /** qi/s still travelling to the Heart. */
  readonly rate: Num;
  /** The element of the last glyph that tinted it, or null while raw; Spirit from a meeting on, for good. */
  readonly tint: Element | null;
  /** qi/s fixed into Tide along the way so far. */
  readonly fixed: Num;
}

export interface VarietyInfo {
  readonly planet: Planet;
  readonly principle: Principle;
  /** The element this glyph tints passing qi with, or null if it leaves the tint alone. Never Spirit. */
  readonly tint: TintElement | null;
  /** Raw qi/s emitted, for a source; absent for a glyph that emits nothing. */
  readonly emits?: Num;
  /**
   * The raw qi/s the glyph emits for each sealed cell beside it within the
   * arc's radius (Madim), making it a source whose emission the layout
   * decides; absent for every other glyph. The router reads it.
   */
  readonly kindles?: number;
  /** True when Ayin boosts this source's emission ("Sol emission +50%"). */
  readonly ayin?: true;
  /**
   * True when the glyph pulls every adjacent source's qi through its own route
   * (Aphrodite); the router does the pulling.
   */
  readonly pulls?: true;
  /**
   * True when the glyph conducts in a straight line across one empty cell
   * (Thoth): the router and paths treat the cell beyond the gap as adjacent.
   */
  readonly jumps?: true;
  /**
   * True when the glyph also fixes Tide from every route beside it, once per
   * route, and spares the glyphs beside it their drain in a breather (Selene).
   */
  readonly salts?: true;
  /**
   * True when the glyph links in a straight line across any number of empty
   * cells to the first cell that is not empty (Helios): the router and paths
   * treat that cell as adjacent.
   */
  readonly shines?: true;
  /**
   * The sides the glyph closes to routes and path reach: `along` its own ring
   * (Kronos), so they step to and from it only inward and outward, or
   * `across` rings (Shabbathai), so they step to and from it only along its ring,
   * or `inward`, to the ring inward of it and the Heart (Kaiwan), so they never
   * step from it toward the Heart, nor to it from there.
   */
  readonly closes?: 'along' | 'across' | 'inward';
  /**
   * True when the glyph leaves a crystal on its cell at the end of each
   * credited focus session in which qi passes through it (Kronos, Shabbathai, Kaiwan).
   */
  readonly crystallises?: true;
  /**
   * True when the qi the glyph sends into the Heart, its own and any route's
   * it passes on, arrives as Spirit (Shemesh): the router reads it at the
   * Heart's step (`heart.ts`), so it acts only from ring 1.
   */
  readonly sendsSpirit?: true;
  /**
   * True when, for meetings, the glyph and the cells two steps from it in a
   * straight line count as beside each other, across the cell between
   * (Levanah). Meetings read it (`meeting.ts`); routes do not.
   */
  readonly meetsAcross?: true;
  /**
   * True when the qi leaving the glyph carries, for meetings, every tint its
   * walk has taken so far as well as its own (Kokab), so one route through
   * the four tints meets there. Meetings read it (`meeting.ts`).
   */
  readonly gathers?: true;
  /**
   * True when the glyph links to the six cells two steps away between the
   * straight lines, each one step long (Nogah): the router and paths treat
   * them as adjacent (`reach.ts`).
   */
  readonly stepsBetween?: true;
  /**
   * True when the glyph also diverts into a target at the end of a straight
   * line of empty cells, however long (Enyalios): `reachesTarget` reads it.
   */
  readonly charges?: true;
  /**
   * How far, in cells, the glyph diverts into the target from: 1, bordering
   * it, when absent; Ishtar's is TUNING.ishtarReach.
   */
  readonly reach?: number;
  /**
   * The factor the qi this glyph diverts into the target counts by against
   * its resistance (Ares); 1 when absent. The qi taken from the route is
   * unchanged, so honey and `forgone` are too.
   */
  readonly conquest?: number;
  /**
   * The factor on the qi of any route that passes this glyph or a glyph
   * beside it (Zeus), once per route however many such glyphs it passes;
   * absent for every other glyph. The router applies it.
   */
  readonly amplifies?: number;
  /**
   * How far, in cells, `amplifies` reaches: 1, the glyph and those beside it
   * (Zeus), when absent; Marduk's is 2.
   */
  readonly amplifiesWithin?: number;
  /**
   * True when a meeting at the glyph or beside it widens to it and every
   * glyph beside it (Tzedek, the Spirit carrier): the qi leaving each is
   * Spirit. Only a true meeting widens, never a cell already widened
   * (`meeting.ts`, `widened`).
   */
  readonly widens?: true;
  /** The store this glyph feeds, which the Inspector shows beside it. */
  readonly store?: 'Tide';
  /**
   * The glyph's principle, applied once to the qi passing through it; the
   * router then applies `tint`. `fixing` is true in focus, when Salt fixes qi
   * into Tide, and false in a breather, when it fixes nothing.
   */
  readonly step: (qi: Qi, fixing: boolean) => Qi;
}

/** Sulphur: multiplies the qi passing through, a source's own included. */
const sulphur = (qi: Qi): Qi => ({ ...qi, rate: mul(qi.rate, TUNING.sulphur) });

/** Mercury: passes qi on without loss. */
const mercury = (qi: Qi): Qi => qi;

/** Salt: in focus, fixes its share of the qi entering the glyph into Tide; in a breather, nothing. */
const salt = (qi: Qi, fixing: boolean): Qi =>
  fixing ? { ...qi, rate: mul(qi.rate, 1 - TUNING.salt), fixed: add(qi.fixed, mul(qi.rate, TUNING.salt)) } : qi;

export const CATALOGUE: Record<Variety, VarietyInfo> = {
  Sol: {
    planet: 'Sun',
    principle: 'Sulphur',
    tint: null,
    emits: D(TUNING.solEmission),
    ayin: true,
    step: sulphur,
  },
  Helios: {
    planet: 'Sun',
    principle: 'Sulphur',
    tint: null,
    emits: D(TUNING.solEmission),
    ayin: true,
    shines: true,
    step: sulphur,
  },
  // Shemesh is a source like Sol; its Fire tint is what it shows its neighbours, since what it sends into the Heart is Spirit.
  Shemesh: {
    planet: 'Sun',
    principle: 'Sulphur',
    tint: 'Fire',
    emits: D(TUNING.solEmission),
    ayin: true,
    sendsSpirit: true,
    step: sulphur,
  },
  Luna: { planet: 'Moon', principle: 'Salt', tint: 'Water', store: 'Tide', step: salt },
  Selene: { planet: 'Moon', principle: 'Salt', tint: 'Water', store: 'Tide', salts: true, step: salt },
  Levanah: { planet: 'Moon', principle: 'Salt', tint: 'Water', store: 'Tide', meetsAcross: true, step: salt },
  Hermes: { planet: 'Mercury', principle: 'Mercury', tint: 'Air', step: mercury },
  Thoth: { planet: 'Mercury', principle: 'Mercury', tint: 'Air', jumps: true, step: mercury },
  Kokab: { planet: 'Mercury', principle: 'Mercury', tint: 'Air', gathers: true, step: mercury },
  Aphrodite: { planet: 'Venus', principle: 'Mercury', tint: 'Earth', pulls: true, step: mercury },
  Ishtar: { planet: 'Venus', principle: 'Mercury', tint: 'Water', reach: TUNING.ishtarReach, step: mercury },
  Nogah: { planet: 'Venus', principle: 'Mercury', tint: 'Earth', stepsBetween: true, step: mercury },
  // Ares' Sulphur multiplies only the qi it diverts; what passes on is unchanged.
  Ares: { planet: 'Mars', principle: 'Sulphur', tint: 'Fire', conquest: TUNING.ares, step: mercury },
  Enyalios: { planet: 'Mars', principle: 'Mercury', tint: 'Fire', charges: true, step: mercury },
  // Madim is a source like Sol, but what it emits the qliphoth beside it decide; its Sulphur multiplies it.
  Madim: { planet: 'Mars', principle: 'Sulphur', tint: 'Fire', kindles: TUNING.madimKindling, step: sulphur },
  // Zeus' Sulphur acts on the routes around him, once each; the router applies it.
  Zeus: { planet: 'Jupiter', principle: 'Sulphur', tint: 'Air', amplifies: TUNING.zeus, step: mercury },
  // Marduk's Sulphur is Zeus's, reaching two cells: the router applies it. It tints passing qi Fire (♐).
  Marduk: { planet: 'Jupiter', principle: 'Sulphur', tint: 'Fire', amplifies: TUNING.zeus, amplifiesWithin: 2, step: mercury },
  // Tzedek's Sulphur widens a meeting at or beside it; it passes qi on, tinting it Air like Zeus.
  Tzedek: { planet: 'Jupiter', principle: 'Sulphur', tint: 'Air', widens: true, step: mercury },
  // Kronos' Salt fixes no Tide: it is spent on crystals. It passes qi on, tinting it Earth.
  Kronos: { planet: 'Saturn', principle: 'Salt', tint: 'Earth', closes: 'along', crystallises: true, step: mercury },
  // Shabbathai's Salt, like Kronos's, fixes no Tide: it is spent on crystals. It passes qi on, tinting it Air (♒).
  Shabbathai: { planet: 'Saturn', principle: 'Salt', tint: 'Air', closes: 'across', crystallises: true, step: mercury },
  // Kaiwan's Salt, like theirs, fixes no Tide: it is spent on crystals. It passes qi on, tinting it Earth (Tav, ♄'s path, is Earth's).
  Kaiwan: { planet: 'Saturn', principle: 'Salt', tint: 'Earth', closes: 'inward', crystallises: true, step: mercury },
};
