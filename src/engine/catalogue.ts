/**
 * The variety catalogue. Its numbers come from TUNING (tuning.ts), which every
 * number the pace runner may tune lives in; it is re-exported here.
 */
import { add, D, mul, type Num } from './num';
import type { Planet, SanctumHolder, Variety } from './hive';
import type { ShellPlanet } from './shells';
import { TUNING } from './tuning';
import { percent } from './pathCatalogue';

export { TUNING };
export * from './pathCatalogue';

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
  /** The glyph's effect in one sentence, its TUNING numbers written in: the Inspector's line under its name. */
  readonly effect: string;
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
    effect: `Emits raw qi and multiplies passing qi ×${TUNING.sulphur}`,
    principle: 'Sulphur',
    tint: null,
    emits: D(TUNING.solEmission),
    ayin: true,
    step: sulphur,
  },
  Helios: {
    planet: 'Sun',
    effect: 'Shines straight across empty cells to the next glyph or the Heart',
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
    effect: 'Emits qi; what it sends into the Heart arrives as 🜀 Spirit',
    principle: 'Sulphur',
    tint: 'Fire',
    emits: D(TUNING.solEmission),
    ayin: true,
    sendsSpirit: true,
    step: sulphur,
  },
  Luna: { planet: 'Moon', effect: `Fixes ${percent(TUNING.salt)} of passing qi into Tide`, principle: 'Salt', tint: 'Water', store: 'Tide', step: salt },
  Selene: { planet: 'Moon', effect: `Fixes ${percent(TUNING.salt)} of each route beside it into Tide; no drain beside it in a breather`, principle: 'Salt', tint: 'Water', store: 'Tide', salts: true, step: salt },
  Levanah: { planet: 'Moon', effect: `Fixes ${percent(TUNING.salt)} of passing qi into Tide; its tint reaches meetings two cells away`, principle: 'Salt', tint: 'Water', store: 'Tide', meetsAcross: true, step: salt },
  Hermes: { planet: 'Mercury', effect: 'Passes qi on without loss', principle: 'Mercury', tint: 'Air', step: mercury },
  Thoth: { planet: 'Mercury', effect: 'Conducts across one empty cell in a straight line', principle: 'Mercury', tint: 'Air', jumps: true, step: mercury },
  Kokab: { planet: 'Mercury', effect: 'Its qi carries every tint its route has taken, for meetings', principle: 'Mercury', tint: 'Air', gathers: true, step: mercury },
  Aphrodite: { planet: 'Venus', effect: 'Pulls adjacent sources’ qi through its route', principle: 'Mercury', tint: 'Earth', pulls: true, step: mercury },
  Ishtar: { planet: 'Venus', effect: `Diverts into a target up to ${TUNING.ishtarReach} cells away`, principle: 'Mercury', tint: 'Water', reach: TUNING.ishtarReach, step: mercury },
  Nogah: { planet: 'Venus', effect: 'Links to the six cells two steps away between the straight lines', principle: 'Mercury', tint: 'Earth', stepsBetween: true, step: mercury },
  // Ares' Sulphur multiplies only the qi it diverts; what passes on is unchanged.
  Ares: { planet: 'Mars', effect: `Qi it diverts counts ×${TUNING.ares} against resistance`, principle: 'Sulphur', tint: 'Fire', conquest: TUNING.ares, step: mercury },
  Enyalios: { planet: 'Mars', effect: 'Diverts down any straight line of empty cells', principle: 'Mercury', tint: 'Fire', charges: true, step: mercury },
  // Madim is a source like Sol, but what it emits the qliphoth beside it decide; its Sulphur multiplies it.
  Madim: { planet: 'Mars', effect: `Emits ${TUNING.madimKindling} qi/s per qliphah beside it`, principle: 'Sulphur', tint: 'Fire', kindles: TUNING.madimKindling, step: sulphur },
  // Zeus' Sulphur acts on the routes around him, once each; the router applies it.
  Zeus: { planet: 'Jupiter', effect: `Each route through or beside him: qi ×${TUNING.zeus}`, principle: 'Sulphur', tint: 'Air', amplifies: TUNING.zeus, step: mercury },
  // Marduk's Sulphur is Zeus's, reaching two cells: the router applies it. It tints passing qi Fire (♐).
  Marduk: { planet: 'Jupiter', effect: `Each route within two cells of him: qi ×${TUNING.zeus}`, principle: 'Sulphur', tint: 'Fire', amplifies: TUNING.zeus, amplifiesWithin: 2, step: mercury },
  // Tzedek's Sulphur widens a meeting at or beside it; it passes qi on, tinting it Air like Zeus.
  Tzedek: { planet: 'Jupiter', effect: 'Beside a meeting: the qi leaving him and his neighbours is 🜀 Spirit', principle: 'Sulphur', tint: 'Air', widens: true, step: mercury },
  // Kronos' Salt fixes no Tide: it is spent on crystals. It passes qi on, tinting it Earth.
  Kronos: { planet: 'Saturn', effect: 'Closed on two sides; leaves a crystal where its qi passes', principle: 'Salt', tint: 'Earth', closes: 'along', crystallises: true, step: mercury },
  // Shabbathai's Salt, like Kronos's, fixes no Tide: it is spent on crystals. It passes qi on, tinting it Air (♒).
  Shabbathai: { planet: 'Saturn', effect: 'Open only along its ring; leaves a crystal where its qi passes', principle: 'Salt', tint: 'Air', closes: 'across', crystallises: true, step: mercury },
  // Kaiwan's Salt, like theirs, fixes no Tide: it is spent on crystals. It passes qi on, tinting it Earth (Tav, ♄'s path, is Earth's).
  Kaiwan: { planet: 'Saturn', effect: 'Closed toward the Heart; leaves a crystal where its qi passes', principle: 'Salt', tint: 'Earth', closes: 'inward', crystallises: true, step: mercury },
};
