/**
 * The variety catalogue and the one table of tunable numbers. Every number the
 * pace runner may tune lives in TUNING; the catalogue only refers to it.
 */
import { add, D, mul, type Num } from './num';
import type { Planet, Variety } from './hive';
import type { SignLevels } from './state';

/** Every tunable number of the hive, in one place (mechanics-nigredo.md). */
export const TUNING = {
  /** Raw qi/s a Sol emits. */
  solEmission: 1,
  /** Sol's Sulphur: the multiplier on qi passing through it, its own included. */
  sulphur: 2,
  /** How much faster the whole hive runs during a breather. */
  breather: 2,
  /**
   * Banking a breather at the end of a flow session (spec 03): its length is
   * this share of the credited time, clamped to [minSeconds, maxSeconds], and
   * none is banked under minCredited seconds credited.
   */
  banking: { share: 1 / 5, minSeconds: 5 * 60, maxSeconds: 15 * 60, minCredited: 10 * 60 },
  /** Luna's Salt: the share of passing qi fixed into Tide during flow. */
  salt: 0.3,
  /**
   * Ares' Sulphur: the qi it diverts into the target counts ×this against the
   * qliphah's resistance. It acts only on conquest, never on honey (ADR 0001).
   */
  ares: 2,
  /**
   * Zeus' Sulphur: the qi on any route passing Zeus or a glyph beside him is
   * multiplied ×this, once per route however many it passes (ADR 0004). A
   * geometry factor: it depends on the layout, never on a level.
   */
  zeus: 1.5,
  /**
   * The zodiac (spec 05). A sign's next level costs baseCost × costGrowth^level;
   * a sign with no base cost cannot be bought yet. Each level adds rulerBonus
   * to its ruler's multiplier, which applies once per route (ADR 0004), and
   * adds triplicityBonus to its element's honey.
   */
  zodiac: {
    costGrowth: 1.6,
    rulerBonus: 0.25,
    triplicityBonus: 0.1,
    baseCost: { Leo: 50, Cancer: 80, Gemini: 2000, Virgo: 3500, Taurus: 6000, Libra: 9000, Aries: 60_000, Scorpio: 90_000, Sagittarius: 120_000, Pisces: 180_000 } as SignLevels,
  },
  /**
   * Each path's base number, which its effect scales by strength
   * (mechanics-nigredo.md, Paths).
   */
  paths: {
    /** Tide releases ×this (spec 03). */
    Samekh: 1.5,
    /** Sol emission +this share. */
    Ayin: 0.5,
    /** The share of a stranded source's qi that decays into the nearest route. */
    Nun: 0.2,
    /** Breather length +this share (spec 03). */
    Resh: 0.2,
    /** Conquest diversion +this many points (spec 04). */
    Tzaddi: 10,
    /** The share of a qliphah's drain that qi entering it ignores (spec 04). */
    Peh: 1,
    /** Qi diverted into a qliphah in the outer ring counts +this share against resistance (mechanics-albedo.md). */
    Teth: 0.5,
    /** The share of qi of another tint an element-locked qliphah takes (mechanics-albedo.md). */
    Lamed: 0.25,
    /** A source's emission +this share for each ring it lies from the Heart (mechanics-albedo.md). */
    Yod: 0.1,
    /** The share of their drain qliphoth in the outer ring lose (mechanics-albedo.md). */
    Kaph: 0.5,
    /** The share of its resistance each qliphah beside a conquest counts as absorbed (mechanics-albedo.md). */
    Mem: 0.1,
  } as Readonly<Record<PathName, number>>,
  /** Path strength is 1 + this × ln(links). */
  pathLinks: 0.5,
  /**
   * Planet level thresholds, in hours of credited flow time on that planet
   * (spec 03). Beyond the table each gap is one hour longer than the last:
   * 23, 30, 38h…
   */
  planetLevels: [0.5, 1.5, 3, 5, 8, 12, 17] as readonly number[],
  /**
   * Flow session lengths in minutes (spec 03): the presets offered, and the
   * bounds of a custom length.
   */
  flowLengths: { presets: [25, 50, 90] as readonly number[], min: 10, max: 180 },
  /**
   * The planet levels that, in Nigredo, bring a Grimoire entry for the variety
   * to come (spec 03). They grant +1 allowance like any other level.
   */
  varietyLevels: [3, 7, 12] as readonly number[],
  /**
   * Conquest (spec 04). A qliphah's resistance is read from its arc's table
   * (resistance below) × swarmFactor^swarms. From ring lockFromRing outward,
   * lockShare of each ring's ordinary qliphoth (rounded) are element-locked. A
   * glyph bordering the target sends divertShare of the qi leaving it, after
   * its drain, into the target; each sealed cell bordering a glyph drains
   * drainPerQliphah of the qi leaving it, capped at all of it.
   */
  conquest: { swarmFactor: 1.05, divertShare: 0.25, drainPerQliphah: 0.05, lockShare: 0.25, lockFromRing: 2 },
  /**
   * How far Ishtar, ♀'s second variety, diverts into the target from, in
   * cells (mechanics-albedo.md); every other glyph must border it.
   */
  ishtarReach: 2,
  /**
   * The royal jelly every swarm so far must have paid, in all, before a new
   * hive maps the ♄ sanctum (spec 06; ♂ and ♃ must be unsealed too). Derived
   * with the Albedo table: it puts ♄ sanctum reached at 50–60h for the plain
   * player (docs/build-log.md, #75).
   */
  saturnJelly: 500,
  /**
   * Each arc's resistance table (ADR 0005): an ordinary qliphah's resistance
   * in each ring (rings[0] is ring 1), and each sanctum's as a multiple of
   * its ring's. Set so the plain pace player reaches the progression map's
   * hours; an unsealed planet's cell takes its ring's ordinary value.
   * Albedo's ring 3, its ♂ and ♃ multiples and swarmFactor are derived
   * together with the Queen row's conquest multiplier and saturnJelly
   * (docs/build-log.md, #75): ring 3 is low enough that a hive conquers all
   * of it, and the ♂ and ♃ sanctums are the cells a hive must grow strong
   * enough for.
   */
  resistance: {
    Nigredo: { rings: [1_000, 18_000], sanctums: { Mercury: 4 / 3, Venus: 1 } },
    Albedo: { rings: [1_000, 18_000, 40_000], sanctums: { Mercury: 4 / 3, Venus: 1, Mars: 45, Jupiter: 60 } },
  } as Readonly<Record<BuiltArc, ResistanceTable>>,
  /**
   * The elements a qliphah may be locked to in each arc: those the arc can
   * make. Fire joins them in any hive generated once ♂ is unsealed
   * (`lockElements` in arc.ts).
   */
  lockElements: {
    Nigredo: ['Water', 'Air', 'Earth'],
    Albedo: ['Water', 'Air', 'Earth'],
  } as Readonly<Record<BuiltArc, readonly Element[]>>,
  /**
   * Royal jelly paid by a swarm (spec 06): floor((conquest × conquests +
   * sanctum × sanctums) × (1 + log10(hive honey) / logDivisor)). A sanctum is
   * also a conquest, so it counts 1 + 5. Fixed by the spec, not tuned.
   */
  jelly: { conquest: 1, sanctum: 5, logDivisor: 10 },
  /**
   * The Queen row (spec 06, #64): each item's next level costs base ×
   * growth^level royal jelly, up to its cap (null for none). Starting honey
   * opens each new hive with honey × L²; the honey multiplier makes honey at
   * the Heart ×(1 + step × L) (ADR 0001); the conquest multiplier makes
   * diverted qi count ×(1 + step × L) against resistance, and never reaches
   * honey (#75); Conduit is +L permanent Conduit allowance; the starting kit
   * opens L ring-1 cells, at most the five beside the Heart that are not the
   * opening cell. Only the two multipliers and Conduit act on the hive a
   * purchase is made in, so the multipliers are the cheap ones: the first
   * swarm's 28–30 jelly buys four levels of each, and the first swarm is
   * worthwhile on seeds 1, 4, 5, 7 and 42 (docs/build-log.md, #64 and #75).
   */
  queen: {
    startingHoney: { base: 5, growth: 1.6, cap: null, honey: 100 },
    multiplier: { base: 2, growth: 1.3, cap: null, step: 0.25 },
    conquest: { base: 2, growth: 1.3, cap: null, step: 4 },
    conduit: { base: 8, growth: 2, cap: 3 },
    kit: { base: 5, growth: 1.8, cap: 5 },
  },
} as const;

/** The four macro stages of the game. */
export type Arc = 'Nigredo' | 'Albedo' | 'Citrinitas' | 'Rubedo';

/** The arcs built so far: those `arcOf` can return, and every arc-keyed value covers. */
export type BuiltArc = Extract<Arc, 'Nigredo' | 'Albedo'>;

/**
 * One arc's resistance table (ADR 0005): an ordinary qliphah's resistance in
 * each ring (rings[0] is ring 1), and each sanctum's as a multiple of its
 * ring's.
 */
export interface ResistanceTable {
  readonly rings: readonly number[];
  readonly sanctums: Readonly<Partial<Record<Planet, number>>>;
}

/** The six Nigredo paths and the five Albedo ones, by the name of their Hebrew letter. */
export type PathName = 'Samekh' | 'Ayin' | 'Nun' | 'Resh' | 'Tzaddi' | 'Peh' | 'Teth' | 'Lamed' | 'Yod' | 'Kaph' | 'Mem';

export interface PathInfo {
  /** The two planets the path joins. */
  readonly planets: readonly [Planet, Planet];
  readonly letter: string;
  readonly trump: string;
  /** Its one-sentence effect, the base number written in. */
  readonly effect: string;
  /** The base number, from TUNING.paths. */
  readonly base: number;
}

/** A share as a whole percentage: 0.5 → `50%`. */
const percent = (share: number): string => `${Math.round(share * 100)}%`;

/** The paths, in the order they are reported (mechanics-nigredo.md, Paths). */
export const PATHS: Readonly<Record<PathName, PathInfo>> = {
  Samekh: {
    planets: ['Sun', 'Moon'],
    letter: 'ס',
    trump: 'Temperance',
    effect: `Tide releases ×${TUNING.paths.Samekh}`,
    base: TUNING.paths.Samekh,
  },
  Ayin: {
    planets: ['Sun', 'Mercury'],
    letter: 'ע',
    trump: 'Devil',
    effect: `Sol emission +${percent(TUNING.paths.Ayin)}`,
    base: TUNING.paths.Ayin,
  },
  Nun: {
    planets: ['Sun', 'Venus'],
    letter: 'נ',
    trump: 'Death',
    effect: `Stranded qi decays into the nearest route at ${percent(TUNING.paths.Nun)}`,
    base: TUNING.paths.Nun,
  },
  Resh: {
    planets: ['Mercury', 'Moon'],
    letter: 'ר',
    trump: 'Sun',
    effect: `Breather length +${percent(TUNING.paths.Resh)}`,
    base: TUNING.paths.Resh,
  },
  Tzaddi: {
    planets: ['Venus', 'Moon'],
    letter: 'צ',
    trump: 'Star',
    effect: `Conquest diversion +${TUNING.paths.Tzaddi} points`,
    base: TUNING.paths.Tzaddi,
  },
  // Peh's base (1, the whole drain ignored) is written as "ignores its drain".
  Peh: {
    planets: ['Mercury', 'Venus'],
    letter: 'פ',
    trump: 'Tower',
    effect: 'Qi entering a qliphah ignores its drain',
    base: TUNING.paths.Peh,
  },
  // The five Albedo paths (mechanics-albedo.md, Paths): conquest on ♂'s, reach and rings on ♃'s.
  Teth: {
    planets: ['Jupiter', 'Mars'],
    letter: 'ט',
    trump: 'Strength',
    effect: `Qi diverted into the outer ring counts +${percent(TUNING.paths.Teth)}`,
    base: TUNING.paths.Teth,
  },
  Lamed: {
    planets: ['Mars', 'Sun'],
    letter: 'ל',
    trump: 'Justice',
    effect: `Locked qliphoth take other qi at ${percent(TUNING.paths.Lamed)}`,
    base: TUNING.paths.Lamed,
  },
  Yod: {
    planets: ['Jupiter', 'Sun'],
    letter: 'י',
    trump: 'Hermit',
    effect: `Sources emit +${percent(TUNING.paths.Yod)} per ring from the Heart`,
    base: TUNING.paths.Yod,
  },
  Kaph: {
    planets: ['Jupiter', 'Venus'],
    letter: 'כ',
    trump: 'Wheel of Fortune',
    effect: `Qliphoth in the outer ring drain ${percent(TUNING.paths.Kaph)} less`,
    base: TUNING.paths.Kaph,
  },
  Mem: {
    planets: ['Mars', 'Mercury'],
    letter: 'מ',
    trump: 'Hanged Man',
    effect: `A conquest weakens each qliphah beside it by ${percent(TUNING.paths.Mem)}`,
    base: TUNING.paths.Mem,
  },
};

/** Whether `x` names a path. */
export const isPath = (x: unknown): x is PathName => typeof x === 'string' && Object.hasOwn(PATHS, x);

/** The four elements a glyph may tint qi with. Spirit comes later. */
export type Element = 'Fire' | 'Water' | 'Air' | 'Earth';

export type Principle = 'Sulphur' | 'Salt' | 'Mercury';

/**
 * Qi on its way along a route; each glyph's step passes it on. Later
 * principles may extend this packet.
 */
export interface Qi {
  /** qi/s still travelling to the Heart. */
  readonly rate: Num;
  /** The element of the last glyph that tinted it, or null while raw. */
  readonly tint: Element | null;
  /** qi/s fixed into Tide along the way so far. */
  readonly fixed: Num;
}

export interface VarietyInfo {
  readonly planet: Planet;
  readonly principle: Principle;
  /** The element this glyph tints passing qi with, or null if it leaves the tint alone. */
  readonly tint: Element | null;
  /** Raw qi/s emitted, for a source; absent for a glyph that emits nothing. */
  readonly emits?: Num;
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
  /** The store this glyph feeds, which the Inspector shows beside it. */
  readonly store?: 'Tide';
  /**
   * The glyph's principle, applied once to the qi passing through it; the
   * router then applies `tint`. `fixing` is true in flow, when Salt fixes qi
   * into Tide, and false in a breather, when it fixes nothing.
   */
  readonly step: (qi: Qi, fixing: boolean) => Qi;
}

/** Sulphur: multiplies the qi passing through, a source's own included. */
const sulphur = (qi: Qi): Qi => ({ ...qi, rate: mul(qi.rate, TUNING.sulphur) });

/** Mercury: passes qi on without loss. */
const mercury = (qi: Qi): Qi => qi;

/** Salt: in flow, fixes its share of the qi entering the glyph into Tide; in a breather, nothing. */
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
  Luna: { planet: 'Moon', principle: 'Salt', tint: 'Water', store: 'Tide', step: salt },
  Selene: { planet: 'Moon', principle: 'Salt', tint: 'Water', store: 'Tide', salts: true, step: salt },
  Hermes: { planet: 'Mercury', principle: 'Mercury', tint: 'Air', step: mercury },
  Thoth: { planet: 'Mercury', principle: 'Mercury', tint: 'Air', jumps: true, step: mercury },
  Aphrodite: { planet: 'Venus', principle: 'Mercury', tint: 'Earth', pulls: true, step: mercury },
  Ishtar: { planet: 'Venus', principle: 'Mercury', tint: 'Water', reach: TUNING.ishtarReach, step: mercury },
  // Ares' Sulphur multiplies only the qi it diverts; what passes on is unchanged.
  Ares: { planet: 'Mars', principle: 'Sulphur', tint: 'Fire', conquest: TUNING.ares, step: mercury },
  // Zeus' Sulphur acts on the routes around him, once each; the router applies it.
  Zeus: { planet: 'Jupiter', principle: 'Sulphur', tint: 'Air', amplifies: TUNING.zeus, step: mercury },
};
