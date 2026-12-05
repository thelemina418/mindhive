/**
 * The one table of tunable numbers (mechanics-nigredo.md, mechanics-albedo.md,
 * mechanics-citrinitas.md). Every number the pace runner may tune lives here;
 * the catalogue only refers to it, and re-exports it.
 */
import type { BuiltArc, Element, PathName, ResistanceTable } from './catalogue';
import type { Decan, LevelledQi, SignLevels } from './state';

/** A decan's tunable numbers: its first level's cost, the growth of each next, and the share a level adds. */
export interface DecanTuning {
  readonly base: number;
  readonly growth: number;
  readonly bonus: number;
}

/** Every tunable number of the hive, in one place (mechanics-nigredo.md). */
export const TUNING = {
  /** Raw qi/s a Sol emits. */
  solEmission: 1,
  /** Sol's Sulphur: the multiplier on qi passing through it, its own included. */
  sulphur: 2,
  /** How much faster the whole hive runs during a breather. */
  breather: 2,
  /**
   * Banking a breather at the end of a focus session (spec 03): its length is
   * this share of the credited time, clamped to [minSeconds, maxSeconds], and
   * none is banked under minCredited seconds credited.
   */
  banking: { share: 1 / 5, minSeconds: 5 * 60, maxSeconds: 15 * 60, minCredited: 10 * 60 },
  /** Luna's Salt: the share of passing qi fixed into Tide during focus. */
  salt: 0.3,
  /**
   * Ares' Sulphur: the qi it diverts into the target counts ×this against the
   * qliphah's resistance. It acts only on conquest, never on honey (ADR 0001).
   */
  ares: 2,
  /**
   * Madim, ♂'s third variety (#59, mechanics-rubedo.md): the raw qi/s it
   * emits for each sealed cell beside it within the arc's radius, half a Sol's.
   * Its Sulphur then multiplies it like a Sol's own.
   */
  madimKindling: 0.5,
  /**
   * Zeus' Sulphur: the qi on any route passing Zeus or a glyph beside him is
   * multiplied ×this, once per route however many it passes (ADR 0004). A
   * geometry factor: it depends on the layout, never on a level.
   */
  zeus: 1.5,
  /**
   * A crystal (Kronos, mechanics-citrinitas.md): a route walk passing a
   * crystal cell takes ×this, once however many crystals it passes (ADR 0004).
   * A layout factor, never levelled. Confirmed by #31's scan: 1.25–2 moves
   * no milestone hour.
   */
  crystal: 1.5,
  /** Element levels (spec 19, ADR 0015): next cost baseCost × costGrowth^level; each level adds `bonus` to that qi's worth at the Heart (ADR 0004). */
  elements: {
    costGrowth: 1.6,
    baseCost: { Fire: 80, Water: 80, Air: 2000, Earth: 3500, Raw: 50 } satisfies Record<LevelledQi, number> as Readonly<Record<LevelledQi, number>>,
    bonus: { Fire: 0.25, Water: 0.25, Air: 0.25, Earth: 0.25, Raw: 0.1 } satisfies Record<LevelledQi, number> as Readonly<Record<LevelledQi, number>>,
  },
  /** The zodiac's signs (spec 05): next cost baseCost × costGrowth^level, none without a base cost; `modality`, what each level does (#207, `modality.ts`). */
  zodiac: {
    costGrowth: 1.6,
    modality: { generates: 0.1, multiplies: 0.25, keeps: 0.25, drainLess: 0.5 },
    baseCost: { Leo: 50, Cancer: 80, Gemini: 2000, Virgo: 3500, Taurus: 6000, Libra: 9000, Aries: 60_000, Scorpio: 90_000, Sagittarius: 120_000, Pisces: 180_000, Capricorn: 250_000, Aquarius: 360_000 } as SignLevels,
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
    /** A crystal's factor +this (mechanics-citrinitas.md; confirmed by #31's scan). */
    Zain: 0.5,
    /** Qi diverted into any qliphah counts +this share against resistance (mechanics-citrinitas.md; derived with the Supernals multiple, #31). */
    Cheth: 0.25,
    /** The share of its drain qi leaving a crystal cell is spared (mechanics-rubedo.md, #56; confirmed by #63's scan: all nine Rubedo paths ×0.5 or ×2 move the Stone by at most 5h). */
    Beth: 0.5,
    /** Spirit reaching the Heart +this share, once per walk (mechanics-rubedo.md, #56; confirmed by #63's scan: all nine Rubedo paths ×0.5 or ×2 move the Stone by at most 5h). */
    Gimel: 0.5,
    /** Tide fixed +this share, wherever Salt fixes it (mechanics-rubedo.md, #58; confirmed by #63's scan: all nine Rubedo paths ×0.5 or ×2 move the Stone by at most 5h). */
    Tav: 0.5,
    /** Qi diverted into a ring-5 target counts +this share against resistance (mechanics-rubedo.md, #58; confirmed by #63's scan: all nine Rubedo paths ×0.5 or ×2 move the Stone by at most 5h). */
    Shin: 0.25,
    /** The share of its drain qi leaving a ring-5 glyph is spared (mechanics-rubedo.md, #58; confirmed by #63's scan: all nine Rubedo paths ×0.5 or ×2 move the Stone by at most 5h). */
    Qoph: 0.5,
    /** The Stone fills +this share (mechanics-rubedo.md, #57; confirmed by #63's scan: all nine Rubedo paths ×0.5 or ×2 move the Stone by at most 5h). */
    Aleph: 0.25,
    /** A crystal's factor +this for each further crystal cell on the route (mechanics-rubedo.md, #57; confirmed by #63's scan, as Aleph). */
    Daleth: 0.25,
    /** Every source emits +this share (mechanics-rubedo.md, #57; confirmed by #63's scan, as Aleph). */
    Heh: 0.2,
    /** Zeus's factor +this (mechanics-rubedo.md, #57; confirmed by #63's scan, as Aleph). */
    Vav: 0.25,
  } as Readonly<Record<PathName, number>>,
  /** Path strength is 1 + this × ln(touching pairs). */
  pathPairs: 0.5,
  /**
   * Planet level thresholds, in hours of credited focus time on that planet
   * (spec 03). Beyond the table each gap is one hour longer than the last:
   * 23, 30, 38h…
   */
  planetLevels: [0.5, 1.5, 3, 5, 8, 12, 17] as readonly number[],
  /**
   * ☉'s level thresholds, in hours of all credited focus time (spec 14, ADR
   * 0011): ☉ levels from every session, whether or not it holds a habit
   * (ADR 0013), and is never an Hour. Re-derived against
   * the plain player so ☉'s levels fall in the same cycles as when it held one
   * of the player's habits (`docs/build-log.md`, #117). Beyond the table each
   * gap is one hour longer than the last, as `planetLevels`.
   */
  sunLevels: [0.5, 2, 5.5, 9, 15.5, 24, 34, 45.5, 59, 80.5, 108, 140, 190, 250] as readonly number[],
  /**
   * Focus session lengths in minutes (spec 03): the presets offered, the
   * bounds of a custom length, and where an untimed session ends by itself
   * (spec 10).
   */
  focusLengths: { presets: [25, 50, 90] as readonly number[], min: 10, max: 180, untimed: 180 },
  /**
   * Away time (spec 11): in an untimed session, a hidden stretch longer than
   * this many seconds is held for the honesty report, all of it; a shorter one
   * counts as working.
   */
  awayStretch: 30 * 60,
  /**
   * The planet levels that, in Nigredo, bring a Grimoire entry for the variety
   * to come (spec 03). They grant +1 allowance like any other level.
   */
  varietyLevels: [3, 7, 12] as readonly number[],
  /**
   * Conquest (spec 04). A qliphah's resistance is read from its arc's table
   * (resistance below) × swarmFactor^swarms. From ring lockFromRing outward,
   * lockShare of each ring's ordinary qliphoth (rounded) are element-locked.
   * Each sealed cell bordering a glyph drains drainPerQliphah of the qi
   * leaving it, capped at all of it.
   */
  conquest: { swarmFactor: 1.05, drainPerQliphah: 0.05, lockShare: 0.25, lockFromRing: 2 },
  /**
   * The tithe (spec 12): the share of the qi leaving it, after its drain, that
   * a glyph bordering the target sends into the target, by the save's setting.
   * Light is the fixed share every hive diverted before.
   */
  tithe: { Light: 0.25, Even: 0.5, Heavy: 0.75 },
  /**
   * How far Ishtar, ♀'s second variety, diverts into the target from, in
   * cells (mechanics-albedo.md); every other glyph must border it.
   */
  ishtarReach: 2,
  /**
   * The royal jelly every swarm so far must have paid, in all, before a new
   * hive maps the ♄ sanctum (spec 06; ♂ and ♃ must be unsealed too). Derived
   * with the Albedo table: it puts ♄ sanctum reached at 50–60h for the plain
   * player (docs/build-log.md, #75). Re-derived by #89 (auto-targeting in
   * every arc) from 500: with the Albedo table below it puts ♄ unsealed at
   * 58.3–62.5h. The plain player pays 611–624 at the same swarm on all five
   * seeds; outside that, seed 5 or 7 comes a hive early, or seed 1 or 42 a
   * hive late. Re-derived by #133 (paths by contact) with Albedo's table
   * below: 555 maps the ♄ sanctum in the hive founded at 53.3–57.5h on all
   * five seeds; the plain player pays 550–563 at that swarm
   * (docs/build-log.md, #133). Re-derived by #136 (the hive always has a
   * target) with Albedo's table below: 480 maps the ♄ sanctum at 55.0–60.0h
   * and puts ♄ unsealed at 58.3–62.5h on all five seeds; 470 gives the same
   * hours, 490 a hive late on seed 5 (#136); #186 lowered it to 410, its pace fixes to 395 (build log).
   */
  saturnJelly: 395,
  /**
   * The royal jelly every swarm so far must have paid, in all, before a new
   * hive maps the Supernals sanctum (spec 07; its mark is drawn from the start
   * of Citrinitas, but it cannot be reached before). Derived with the
   * Supernals multiple (docs/build-log.md, #31; confirmed with the shells and
   * points by #37: 1 250–1 350 give the same hours). Since the six planetary
   * shells gate the Abyss (#47) it picks the crossing hive, and the Abyss is
   * crossed at about 125–145h for the plain player (#48). #48 raised it from
   * 1 300: the plain player pays every total from 1 300 to 1 400 at the same
   * swarm on all five seeds, so its hours are unchanged, while rectification's
   * honey had the searching player pay 1 300 a hive sooner on seed 4 and
   * cross two hives before the plain player. #89 raised it to 1 365: once the
   * hive targets for itself in every arc, seed 4 paid 1 353 a hive sooner and
   * crossed at 124.2h; 1 354–1 374 keeps every other seed's crossing hive.
   * #136 lowered it to 1 230 with Albedo's re-derived table: at 1 365 seeds
   * 5, 7 and 42 crossed at 149.2–152.5h; 1 230 crosses at 131.7–143.3h on
   * every seed. At 1 215 seed 4 crosses a hive sooner, at 125.8h, and at
   * 1 240 seed 42 a hive later, at 149.2h (docs/build-log.md, #136).
   */
  abyssJelly: 1230,
  /**
   * The share of the Supernals sanctum's resistance absorbed at which each of
   * its points lights (spec 07, #36): Binah, then Chokmah. Kether's is the
   * whole resistance, the crossing itself, so it has no number here.
   * Derived (#48, docs/build-log.md): three tenths and six tenths. With the
   * Abyss gated by the six planetary shells (#47), every planet is rectified
   * before Spirit reaches the sanctum, so it flows evenly through the hold
   * and near-even thresholds split it best (#37's tenth and three tenths
   * fitted a hold in which Spirit grew). Lighting grants nothing (ADR 0002).
   */
  supernalPoints: { Binah: 0.3, Chokmah: 0.6 },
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
   * #89 re-derived Nigredo's and Albedo's once the hive targets for itself
   * after every conquest (docs/build-log.md, 11): Nigredo's ring 2 lowered to
   * 10 000 with ☿ kept at 24 000 and ♀ at 20 000, so ♀ is unsealed at
   * 6.7–7.5h; Albedo's ring 3 45 000, ♂ ×30 (so the plain player unseals it
   * within a hive of the searching player), ♃ ×80 and ♄ ×40, with
   * saturnJelly, so ♄ is unsealed at 60h ± 3h.
   * #133 re-derived both once paths light by contact (docs/build-log.md,
   * #133): Nigredo's ring 2 7 000 with ☿ kept at 24 000 and ♀ at 21 500, so
   * ♀ falls at 6.7–7.5h and the first swarm at 9.2–10.0h; Albedo's ring 3
   * 35 000, ♂ ×16 (so the plain player unseals it in hive 3 on every seed,
   * at 15h or later, and within a hive of the searching player), ♃ ×80
   * and ♄ ×60, with saturnJelly, so ♄ is unsealed at 58.3–61.7h.
   * #135 re-derived both once the plain player works a ☉ habit, whose
   * Dignity reaches nearly every route (ADR 0013; docs/build-log.md, #135):
   * Nigredo's ring 2 8 000 with ☿ kept at 24 000 and ♀ at 42 000, so ♀ falls
   * at 6.7–7.5h and the first swarm at 9.2–10.0h; Albedo's ♂ ×20 (700 000),
   * so the plain player unseals it in hive 3 on every seed at 17.5h or later.
   * #136 re-derived Albedo's once the hive chooses a target during the plain
   * player's own placement (docs/build-log.md, #136): ring 2 48 000, ring 3
   * 32 000 (☿ and ♀ kept at 24 000 and 18 000), ♂ ×25 and ♃ ×60, so seed 4's hive 2 no longer takes ♃ before
   * 15h and ♂ and ♃ fall at 16.7–34.2h and 19.2–48.3h on every seed.
   * Albedo's ring 2 sits above its ring 3 on purpose (ADR 0005, #136): seed
   * 4's second hive diverted into ♃ about four times what a ring-3 cell gets,
   * so ♃ fell at 13.3–15.0h at any multiple from ×20 to ×300, and from ×90 up
   * seed 5 took it only at 70h. Ring 2 at 40 000 or more slows a second
   * hive's way to ♃ through the ring-2 cells around it; ring 3, which a hive
   * must still conquer to reach the sanctums, stays cheap enough that every
   * seed reaches ♂ and ♃ inside 15–60h. #186 re-derived it again, and its pace fixes (♄ ×200) once more.
   */
  resistance: {
    Nigredo: { rings: [1_000, 8_000], sanctums: { Mercury: 3, Venus: 5.25 } },
    Albedo: { rings: [1_000, 53_500, 43_000], sanctums: { Mercury: 48 / 107, Venus: 36 / 107, Mars: 16, Jupiter: 72, Saturn: 200 } },
    // Derived (#31, docs/build-log.md): Albedo's rings 1–3 and multiples, ring 4 at 100 000 and the shared swarmFactor,
    // confirmed by the scan; the Supernals, mapped once `abyssJelly` is paid, set so the hive that may cross does so
    // at about 130–140h. ♄'s ×80 (Albedo's table) confirmed: ♄ unsealed at 57.5–62.5h.
    // #37 re-derived it with the averse shells (#35) and the Supernals' points (#36): the shells' multiples of ring 4
    // rise in the order of the spheres from ring 4's own (no corner easier than before the shells), and the Supernals
    // rise from #31's ×45 000 to ×60 000 of ring 4, so the hive that may cross holds the Abyss long enough.
    // #48 kept every multiple with the gate (#47) and rectification (#46) in: the Abyss opens at 125.8–140.8h, when
    // the crossing hive's last planetary shell falls, and is crossed 0–5 cycles later, at 126.7–141.7h (about
    // 125–145h, spec 07).
    Citrinitas: {
      rings: [1_000, 18_000, 40_000, 100_000],
      sanctums: { Mercury: 4 / 3, Venus: 1, Mars: 45, Jupiter: 60, Supernals: 60_000 },
      shells: { Moon: 1, Mercury: 1.02, Venus: 1.05, Sun: 1.1, Mars: 1.3, Jupiter: 1.6 },
    },
    // Derived (#63, docs/build-log.md): Citrinitas's table, with ring 5 at ×2.5 ring 4's resistance, confirmed: ring 5
    // at ×1.5 or ×5 moves the Stone by at most 2.5h, since a Rubedo hive swarms at its jelly, not when a ring falls.
    // Rubedo's Supernals cell is laid open, so its multiple here is never read.
    Rubedo: {
      rings: [1_000, 18_000, 40_000, 100_000, 100_000 * 2.5],
      sanctums: { Mercury: 4 / 3, Venus: 1, Mars: 45, Jupiter: 60, Supernals: 60_000 },
      shells: { Moon: 1, Mercury: 1.02, Venus: 1.05, Sun: 1.1, Mars: 1.3, Jupiter: 1.6 },
    },
  } satisfies Record<BuiltArc, ResistanceTable> as Readonly<Record<BuiltArc, ResistanceTable>>,
  /**
   * The elements a qliphah may be locked to in each arc: those the arc can
   * make. Fire joins them in any hive generated once ♂ is unsealed
   * (`lockElements` in arc.ts).
   */
  lockElements: {
    Nigredo: ['Water', 'Air', 'Earth'],
    Albedo: ['Water', 'Air', 'Earth'],
    Citrinitas: ['Water', 'Air', 'Earth', 'Fire'],
    Rubedo: ['Water', 'Air', 'Earth', 'Fire'],
  } satisfies Record<BuiltArc, readonly Element[]> as Readonly<Record<BuiltArc, readonly Element[]>>,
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
  /**
   * Rectification (spec 07, #46): once its averse shell has fallen in a hive,
   * a sign's levels count × `sign` in both of its effects, and a planet's
   * multiplier on each route through its glyphs is × `planet`, until the
   * swarm. Derived (#48, docs/build-log.md): ×1.5 each. Neither moves when a
   * cell falls, since a hive conquers as fast as its glyphs reach cells; they
   * set how long the gated hold at the Abyss lasts.
   */
  rectified: { sign: 1.5, planet: 1.5 },
  /**
   * Dignity (spec 14): the qi on every route through a planet's glyphs is
   * × (1 + k·log₂(1 + h)), h its credited hours on its habit this hive, once
   * per route. `k` set by the pace runs (docs/build-log.md, 14 / #118).
   */
  dignity: { k: 0.1 },
  /**
   * The decans (spec 07, #24): each decan's next level costs base ×
   * growth^level honey, and each level adds `bonus` to its ruler's factor on
   * a route through its shape (ADR 0004). Base is 100 × its
   * sign's base cost, ×2 for II and ×4 for III; growth 1.8; bonus 0.2 for a
   * line, 0.3 for a triangle and 0.6 for a ring (mechanics-citrinitas.md).
   * Confirmed by #31's scan: growth 1.5–2.2, bases ×0.3–×3 and bonuses
   * ×0.5–×2 move the plain player's crossing by at most 1.7h.
   */
  decans: {
    'Aries I': { base: 6_000_000, growth: 1.8, bonus: 0.2 }, 'Aries II': { base: 12_000_000, growth: 1.8, bonus: 0.3 }, 'Aries III': { base: 24_000_000, growth: 1.8, bonus: 0.6 },
    'Taurus I': { base: 600_000, growth: 1.8, bonus: 0.2 }, 'Taurus II': { base: 1_200_000, growth: 1.8, bonus: 0.3 }, 'Taurus III': { base: 2_400_000, growth: 1.8, bonus: 0.2 },
    'Gemini I': { base: 200_000, growth: 1.8, bonus: 0.2 }, 'Gemini II': { base: 400_000, growth: 1.8, bonus: 0.3 }, 'Gemini III': { base: 800_000, growth: 1.8, bonus: 0.6 },
    'Cancer I': { base: 8_000, growth: 1.8, bonus: 0.2 }, 'Cancer II': { base: 16_000, growth: 1.8, bonus: 0.3 }, 'Cancer III': { base: 32_000, growth: 1.8, bonus: 0.6 },
    'Leo I': { base: 5_000, growth: 1.8, bonus: 0.2 }, 'Leo II': { base: 10_000, growth: 1.8, bonus: 0.3 }, 'Leo III': { base: 20_000, growth: 1.8, bonus: 0.2 },
    'Virgo I': { base: 350_000, growth: 1.8, bonus: 0.3 }, 'Virgo II': { base: 700_000, growth: 1.8, bonus: 0.6 }, 'Virgo III': { base: 1_400_000, growth: 1.8, bonus: 0.2 },
    'Libra I': { base: 900_000, growth: 1.8, bonus: 0.6 }, 'Libra II': { base: 1_800_000, growth: 1.8, bonus: 0.3 }, 'Libra III': { base: 3_600_000, growth: 1.8, bonus: 0.2 },
    'Scorpio I': { base: 9_000_000, growth: 1.8, bonus: 0.3 }, 'Scorpio II': { base: 18_000_000, growth: 1.8, bonus: 0.6 }, 'Scorpio III': { base: 36_000_000, growth: 1.8, bonus: 0.3 },
    'Sagittarius I': { base: 12_000_000, growth: 1.8, bonus: 0.3 }, 'Sagittarius II': { base: 24_000_000, growth: 1.8, bonus: 0.3 }, 'Sagittarius III': { base: 48_000_000, growth: 1.8, bonus: 0.2 },
    'Capricorn I': { base: 25_000_000, growth: 1.8, bonus: 0.3 }, 'Capricorn II': { base: 50_000_000, growth: 1.8, bonus: 0.2 }, 'Capricorn III': { base: 100_000_000, growth: 1.8, bonus: 0.6 },
    'Aquarius I': { base: 36_000_000, growth: 1.8, bonus: 0.6 }, 'Aquarius II': { base: 72_000_000, growth: 1.8, bonus: 0.3 }, 'Aquarius III': { base: 144_000_000, growth: 1.8, bonus: 0.6 },
    'Pisces I': { base: 18_000_000, growth: 1.8, bonus: 0.3 }, 'Pisces II': { base: 36_000_000, growth: 1.8, bonus: 0.2 }, 'Pisces III': { base: 72_000_000, growth: 1.8, bonus: 0.3 },
  } as Readonly<Record<Decan, DecanTuning>>,
  /**
   * The Philosopher's Stone (spec 08, #52): the Spirit each of its four
   * stages, Black, White, Yellow and Red, needs in the first Stone, filled in
   * turn; each doubles the last, the first about three Supernals'
   * resistances. Derived with the royal jelly below (#63, docs/build-log.md):
   * the plain player makes the first Stone at 237.5–240.0h (about 250h,
   * ADR 0005). At half or five times these, it moves by at most 2.5h.
   *
   * Multiplicatio (#54): completion k multiplies the qi every source emits by
   * `multiplier^k`, so after n Stones by `multiplier^(n(n+1)/2)` (ADR 0007).
   * Stone k's total is the first's × `growth^(k−1)` × the multiplier its
   * Spirit is made at, `multiplier^(k(k−1)/2)`: its requirement outgrows its
   * multiplier, so each Stone takes `growth` times the hours of the last on
   * the same hive. Both confirmed by #63's scan: numbers pass e308 at
   * 272.5–303.3h; at growth 30 or 300 they do not by 400h.
   *
   * The stages wait for royal jelly (#63, as the Supernals do, #31): stage i
   * of the first Stone fills only once the swarms have paid `jelly[i]` royal
   * jelly in all; until then the Stone holds full at the stages before it and
   * the Spirit beyond gathers nothing. Black waits for none. Multiplicatio's
   * Stones wait for none. Jelly paid grows steadily, 200–240 a Rubedo hive on
   * every seed, where the Spirit a hive sends in varies a hundredfold. #89
   * raised Red's to 3070, once the hive targets for itself in every arc: at
   * 3000 seed 7 made the Stone at 235.8h, at the edge of about 250h; at 3070
   * the plain player makes it at 237.5–251.7h. Red's 3000 was the gate that keeps the searching player's Stone no more than a
   * hive before the plain player's on all five seeds; 3200 puts the plain
   * player's at 253.3–259.2h, but the searching player's two hives sooner on
   * seed 4. #136 lowered Red's to 2900 with Albedo's re-derived table and
   * abyssJelly 1 230: at 3070 seed 1 made no Stone by 270h; at 2900 the plain
   * player makes it at 242.5–258.3h (docs/build-log.md, #136).
   */
  stone: { stages: [2e10, 4e10, 8e10, 1.6e11], jelly: [0, 1950, 2600, 2900], multiplier: 10, growth: 2 },
  queen: {
    startingHoney: { base: 5, growth: 1.6, cap: null, honey: 100 },
    multiplier: { base: 2, growth: 1.3, cap: null, step: 0.25 },
    conquest: { base: 2, growth: 1.3, cap: null, step: 4 },
    conduit: { base: 8, growth: 2, cap: 3 },
    kit: { base: 5, growth: 1.8, cap: 5 },
  },
  /** Each vow's numbers (spec 17), its royal jelly multiplier `jelly` first; never pace-moving, as the plain player takes none (ADR 0005). */
  vows: {
    Regrowth: { jelly: 2, share: 0.1 }, // #195: every qliphah regrows `share` of its resistance per hour the hive produces.
    // Hardening (#196): each conquest multiplies the resistance of the mapped qliphoth bordering it by `harden`; fulfilled, by `weaken`.
    Hardening: { jelly: 1.75, harden: 1.2, weaken: 0.9 },
    /** Wards (#197): a warded qliphah takes diverted qi only while `glyphs` divert into it at once; fulfilled, `conduit` more Conduits in every hive. */
    Wards: { jelly: 1.75, glyphs: 2, conduit: 1 },
    Weight: { jelly: 1.5, resistance: 2, conquest: 1.5 }, // #198: every resistance ×`resistance`; fulfilled, diverted qi counts ×`conquest` beside the Queen row's.
  },
} as const;
