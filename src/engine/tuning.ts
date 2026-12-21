import type { AchievementRow } from './achievements';
import type { Option } from './options';
import type { Planet } from './planets';
import type { Yield } from './map';

/**
 * The one table of tunable numbers. Every number the pace runner may tune
 * lives here (ADR 0005's method).
 */
/** A shell's husks (`TUNING.husks`): null for a shell that sends none. */
export interface Husks {
  readonly every: number;
  readonly quicken: number;
  readonly fly: number;
  readonly takes: number;
  readonly harder: number;
  readonly back: number;
  /** The honey of a cell's first scaffold at no alarm. */
  readonly scaffold: number;
  /** How much dearer a scaffold is a step of alarm: × `(1 + alarm × dearer)^wax.alarmPower`. */
  readonly dearer: number;
}

/** A shell's numbers set by play (ADR 0019): her holds, her deposit odds and, where they differ from `TUNING.husks`, her husks. */
export interface Played {
  readonly holds: { readonly base: number; readonly growth: number; readonly heart: number };
  readonly deposits: { readonly x8: number; readonly x4: number };
  readonly husks?: Husks | null;
  /** Her prices over Lilith's where they are not `ladder.prices^place`: Propylaia's as played, 1 ÷ 1.75 (#352). */
  readonly prices?: number;
}

export const TUNING = {
  /** How much faster the hive plays during a breather than in a focus session. */
  breather: 2,
  /**
   * Banking a breather at the end of a focus session (spec 03): its length is
   * this share of the credited time, clamped to [minSeconds, maxSeconds], and
   * none is banked under minCredited seconds credited.
   */
  banking: { share: 1 / 5, minSeconds: 5 * 60, maxSeconds: 15 * 60, minCredited: 10 * 60 },
  /**
   * Planet level thresholds, in hours of credited focus time on that planet,
   * the game as built's (progression-map.md, Planets). Beyond the table each
   * gap is one hour longer than the last: 23, 30, 38h…
   */
  planetLevels: [0.5, 1.5, 3, 5, 8, 12, 17] as readonly number[],
  /**
   * ☉'s level thresholds, in hours of all credited focus time (ADR 0011): ☉
   * levels from every session, whatever its habit. Beyond the table each gap
   * is one hour longer than the last, as `planetLevels`.
   */
  sunLevels: [0.5, 2, 5.5, 9, 15.5, 24, 34, 45.5, 59, 80.5, 108, 140, 190, 250] as readonly number[],
  /**
   * Focus session lengths in minutes: the presets offered, the bounds of a
   * custom length, and where an untimed session ends by itself.
   */
  focusLengths: { presets: [25, 50, 90] as readonly number[], min: 10, max: 180, untimed: 180 },
  /**
   * Away time: in an untimed session, a hidden stretch longer than this many
   * seconds is held for the honesty report, all of it; a shorter one counts
   * as working.
   */
  awayStretch: 30 * 60,
  /**
   * Deposits (spec 02): each cell but the two hearts and the cells beside the
   * Heart rolls once, ×8 at `x8`, ×4 at `x4`, else ×1.
   */
  deposits: { x8: 0.05, x4: 0.13 },
  /**
   * Starting holds (spec 02): a shell cell's full hold is
   * `shell × ladder.holds × ladder.growth^depth` at the shell's place,
   * ×`shellHeart` for the shell's heart; the hive's ground holds `hive`.
   */
  holds: { shell: 17000, shellHeart: 1, hive: 100 },
  /**
   * Shells whose numbers are set by play (ADR 0019; spec 02, Propylaia as
   * played): their `holds` (`base × growth^depth`, her heart × `heart`) and
   * deposit odds stand in for the ladder's derived entries. Propylaia holds
   * 1,000 at every depth, her heart 2,000, and rolls no deposit but her two
   * fixed ones, and sends no husks. Lilith holds 1,000 × 1.055 a depth, her
   * heart ×1.5, her deposits fixed on her formation (spec 06, Lilith, as
   * played).
   */
  played: {
    propylaia: { holds: { base: 1000, growth: 1, heart: 2 }, deposits: { x8: 0, x4: 0 }, husks: null, prices: 1 / 1.75 },
    lilith: { holds: { base: 1000, growth: 1.055, heart: 1.5 }, deposits: { x8: 0, x4: 0 } },
  } as Readonly<Record<string, Played>>,
  /**
   * Her husks (spec 02, The tended hive, Push back; Lilith as played): every
   * shell's from Lilith on until her own numbers say otherwise (Propylaia
   * sends none, `played`). Her heart sends one every `every` seconds ×
   * `quicken` a step of alarm; it flies `fly` seconds a cell of the way and
   * takes `takes` wax × `harder` a step of alarm; a cell with less is hers
   * again at `back` of its full hold. A cell's `n`th wall's scaffold costs
   * `scaffold × wax.growth^(n−1) × (1 + alarm × dearer)^wax.alarmPower`
   * honey, rounded. Past Lilith each shell's are derived from these
   * (`ladder.husks`, `shells.ts`).
   */
  husks: { every: 240, quicken: 0.97, fly: 2, takes: 100, harder: 1.063, back: 0.5, scaffold: 8, dearer: 0.5 } as Husks,
  /**
   * Wax (spec 02, The tended hive, Push back): it stands in walls of `wall`,
   * `walls` to a cell and `chandlery.walls` more a chandlery level. Workers
   * lay `lay` a second each × the cell's warmth × wax processing, at most
   * `layers` to a cell. Each wall's scaffold above the first costs `growth`
   * × the one below, and her alarm makes them dearer to the `alarmPower`
   * (her `husks.scaffold` and `husks.dearer`).
   */
  wax: { wall: 100, walls: 3, lay: 0.3, layers: 3, growth: 1.3, alarmPower: 2.5 },
  /**
   * Demons (spec 02, Demons; The shells' demons): a Malphas holds
   * ×`malphas`; at most `bael` soldiers strike across each edge into a Bael;
   * her cells beside a Buer recover ×`buer`. A Halphas sends a husk every
   * `halphas` × her heart's seconds, a Vepar every `vepar` × (in a breather);
   * Amdusias raises her alarm `amdusias` steps a cell; Valefor's deposit
   * gives × `valefor` its honey; Focalor's cells lose warmth × `focalor` as
   * fast; Raum's building counts `raum` levels lower; Vinea's cells hold
   * `vinea` walls fewer. `near` is how many cells a demon on the hive's
   * ground or Amdusias reaches; a reaching demon wakes once the hive's front
   * comes within `wakes`.
   */
  demons: { malphas: 1.5, bael: 2, buer: 2, halphas: 2, vepar: 1, amdusias: 1, valefor: 0.5, focalor: 2, raum: 1, vinea: 1, near: 2, wakes: 3 },
  /**
   * The ladder (spec 06, Shells; #308): each named shell's holds over
   * `holds.shell` and her growth of hold a depth along the ground, one entry
   * a place, Propylaia first, then Lilith to Thaumiel (`SHELLS`), so each is set
   * for her formation; Choronzon holds × `abyss.holds` besides. Shell 11
   * holds Thaumiel's × `numbered.holds`, each numbered shell after her
   * × `numbered.step` more a place, and each grows by `numbered.growth` a
   * depth, gentler, since her heart lies deeper. Each
   * shell's hold beside the Heart is harder than the last's, Choronzon's the
   * hardest of the named (the Ladder rule, `shells.test.ts`).
   * Strength and point prices past Lilith are hers × `prices^place`
   * (Lilith 0; Propylaia's as played, a point 700 honey). Past Lilith her husks take
   * `husks.takes^place` more wax and her scaffolds cost `husks.scaffold^place`
   * more honey than Lilith's (`shells.ts`, `derivedHusks`).
   */
  ladder: {
    holds: [0.4283, 0.4489, 0.05572, 0.05768, 0.05559, 0.05798, 0.10637, 0.14141, 0.13295, 0.14706, 0.15736, 0.16708] as readonly number[],
    growth: [1.2, 1.2253, 1.125, 1.09766, 1.15039, 1.114, 1.106, 1.04, 1.021, 1.04, 1.028, 1.021] as readonly number[],
    numbered: { holds: 0.5, step: 1.1, growth: 1.01 },
    prices: 1.35,
    husks: { every: 1.2, takes: 1, scaffold: 1.35 },
  },
  /**
   * The numbered shells' formation rule (spec 02, Numbered shells;
   * `numberedFormation`), deepened by #308 so Shell 11's heart lies deeper
   * than Thaumiel's: the glance box (19 × 15, about 46 px a cell), the
   * most cells a row is trimmed at either end, the gap lines (`first` on
   * Shell 11, one more every `every` shells, at most `cap`; each `apart`
   * columns from the last, so the ground between is two cells wide), each
   * line's pass in cells, and how many gaps are tried and the most cells in
   * one: none since #308, since in ground two cells wide a gap leaves a run
   * one cell wide, where the front stalls.
   */
  numberedRule: { box: { columns: 19, rows: 15 }, trim: 4, gapLines: { first: 6, every: 3, cap: 6, apart: 3 }, pass: 2, gaps: { count: 0, size: 1 } },
  /**
   * The bounty (spec 06, Settled): a shell's first defeat pays
   * `base × growth^place` royal jelly (Lilith's place 0), each later defeat of
   * it the first × `repeat^k` after k before, rounded to whole jelly.
   * Propylaia's, at place −1, is 10 ÷ 1.8 → 6 (#305). Provisional for #308,
   * which keeps it at least `queen.fecund.price`, so her first bounty buys a
   * Queen power in the first tending after.
   */
  bounty: { base: 10, growth: 1.8, repeat: 0.25 },
  /**
   * The Abyss (spec 08, Choronzon and the supernal shells): Choronzon holds
   * × `holds` over her place, and her first bounty is × `bounty` over what her
   * place pays (the burst past the Abyss), later defeats reduced from that.
   */
  abyss: { bounty: 3, holds: 1.3 },
  /**
   * Reliquaries (spec 06, Between shells; *proposed*): `count` a shell, the
   * first entry Lilith's and the second every shell's after (Propylaia has
   * none); a reliquary's first take ever pays `jelly` × the shell's first
   * bounty, at least 1, and every later take the honey raising a building to
   * level `level` takes (`raising.honey`), × her prices.
   */
  reliquary: { count: [2, 3] as readonly number[], jelly: 0.1, level: 3 },
  /** A shell's first completion (spec 06, Between shells; *proposed*): `jelly` × her first bounty. */
  completion: { jelly: 0.5 },
  /**
   * The Queen powers (spec 06, Settled; Redeemed spheres, The threshold's
   * powers): each power's first level costs `first` royal jelly, the same for
   * all, so Propylaia's first bounty (6) buys exactly one; each later level
   * `price × growth^level`. Fecund multiplies an attempt's starting brood by
   * `factor^level`, Viaticum starts it with `amount × level` honey, and
   * Quickening multiplies the hatching by `factor^level`. Temenos (one level,
   * `temenos.price`) brings the kit's buildings at level 2 (spec 06, Between
   * shells). Fewer, larger levels are the re-derivation's (#435): these are
   * the starting values.
   */
  queen: {
    first: 5,
    fecund: { price: 5, growth: 2, factor: 1.5 },
    viaticum: { price: 8, growth: 2, amount: 500 },
    quickening: { price: 12, growth: 2, factor: 1.25 },
    temenos: { price: 20, growth: 2 },
  },
  /**
   * Vows (spec 06, Vows in levels): each is taken at a level from 1 to
   * `levels`, and each level the attempt is bound to, across every vow,
   * multiplies its bounty by `bounty`. Each level of Adamant multiplies the
   * shell's recovery by `recovery`, of Ascesis the starting brood and the
   * hatching by `brood`, compounding; each of Vigil starts her alarm `alarm`
   * steps higher.
   */
  vows: { bounty: 1.5, recovery: 1.5, brood: 0.75, alarm: 3, levels: 3 },
  /**
   * The brood (spec 02, The tended hive; Propylaia as played): an attempt
   * starts with `start` bees, `builders` of them builders (in proportion, for
   * a brood Fecund or Ascesis changes), and grows by `hatch` bees/s before the
   * nurses add theirs. Nothing caps it.
   */
  brood: { start: 12, builders: 2, hatch: 1 / 300 },
  /** The honey an attempt starts with at its first tending (Propylaia as played), before Viaticum's. */
  honey: { start: 160 },
  /**
   * The caste mix (spec 04, The tended hive, Orders): a new attempt's
   * soldiers' share of the workers and soldiers. With its tick box on, the
   * soldiers stop at what the front can use: `perEdge` across each edge of
   * the front and `harriers` more (spec 02, Each step 4: ten harriers bring
   * the most harrying gives).
   */
  castes: { soldiers: 0.4, perEdge: 4, harriers: 10 },
  /**
   * Harvest (spec 02, The tended hive): `perCell` workers to a held cell and
   * `levels.room` more for each of its levels, each making `honey`/s × the
   * cell's yield × `1 + levels.honey × level`.
   */
  harvest: { perCell: 4, honey: 0.1 },
  /**
   * A held cell's levels (spec 02, The tended hive, Levels and warmth):
   * building it up to level 1, 2 and 3 takes `work` builder-seconds each; at
   * each level it passes on `carry` of the warmth reaching it, has room for
   * `room` more worker a level, and each worker there makes `honey` more a
   * level. The Heart has no level.
   */
  levels: { work: [150, 600, 2400] as readonly number[], carry: [0.7, 0.85, 0.93, 0.97] as readonly number[], room: 1, honey: 0.5 },
  /** Builders (spec 02, The tended hive): the hive has room for `room` of its own, each doing `work` a second, at most `perCell` to a cell. */
  builders: { room: 4, work: 1, perCell: 2 },
  /**
   * The strike (spec 02, The tended hive, Each step 4): each soldier strikes
   * `perSoldier` hold/s × the warmth of the held cell it stands on; each
   * harrier slows the recovery of the cell the aim points at by `harry`, at
   * most by `harried` (`castes.harriers` of them).
   */
  strike: { perSoldier: 1, harry: 0.05, harried: 0.5 },
  /** Recovery (spec 02, The tended hive, Each step 6): the shell's cells recover `shell` of their full hold per second, up to it. The hive's cells recover nothing (spec 02, The tended hive, Push back). */
  recovery: { shell: 0.0025 },
  /**
   * The rally marker (spec 04, The tended hive, Orders): the front nearest it
   * is struck first, and the readout counts the front cells within `near` of
   * it.
   */
  rally: { near: 2 },
  /**
   * The building kinds (spec 04, The tended hive, Building kinds): each costs
   * `points` of the propolis and no honey, and is built up to `levels`.
   * A nursery has room for `room` nurses a level, a lodge `room` builders
   * beyond the hive's own, an armoury `room` champions. A nectary (♀'s
   * level 2) makes each held deposit beside it × `honey`.
   */
  nursery: { propolis: 1, levels: 5, room: 3 },
  lodge: { propolis: 1, levels: 5, room: 4 },
  armoury: { propolis: 1, levels: 5, room: 1 },
  nectary: { propolis: 1, levels: 1, honey: 1.5 },
  /** The chandlery (spec 04, The tended hive): every cell of the hive holds `walls` more walls a level, wherever it stands, and a cell just taken starts with as many more. */
  chandlery: { propolis: 1, levels: 5, walls: 1 },
  /**
   * A building's levels (spec 04, The tended hive, Levels; Late buildings,
   * *proposed* for 4 and 5): levels 2 to 5 take `work` builder-seconds and
   * `honey`, spent evenly as the work is done, by up to `builders` builders,
   * who go to it in whole stretches when the honey in hand covers `stretch`
   * seconds of the work. Level 4 needs the building's cell at its top level;
   * level 5 a building of another kind beside it at level `beside` or more.
   */
  raising: { work: [300, 900, 2700, 8100] as readonly number[], honey: [600, 2400, 9600, 38400] as readonly number[], builders: 2, stretch: 30, beside: 3 },
  /** Further copies of a kind (spec 04, Late buildings; *proposed*): the first `free` cost the kind's propolis, each after `step` more than the one before. */
  copies: { free: 2, step: 1 },
  /** A champion (spec 04, The tended hive): trained from a soldier for `price` × `growth` for each champion the hive has, on every shell until the pace ticket. */
  champions: { price: 250, growth: 1.8 },
  /**
   * A comb (spec 04, Combs and propolis; *proposed*): a held deposit's own
   * build-up, from level 0 with no top. Its level 1 asks `asks` workers and
   * each level after `dearer` × the last; level n makes the deposit's
   * workers make honey × `1 + honey × n` and gives its cell `room × n` more
   * workers' room. The same on every shell.
   */
  comb: { asks: 5, dearer: 2, honey: 2, room: 2 },
  /**
   * Talismans (spec 07, Talismans, *proposed*): a planet's first point at
   * level `first`, one more every `every` levels after (2, 5, 8, 11…). A
   * 1-point talisman is `step` × its planet's blessing step on its cell and
   * the cells beside it, stacking; ♀'s instead asks `venus` fewer of a comb
   * level's workers for each (spec 04, ♀), never below 1. ♀'s 2-point
   * talisman works its cell as a deposit of yield `deposit` (#428).
   */
  talismans: { first: 2, every: 3, step: 5, venus: 0.2, deposit: 4 as Yield },
  /** The nurse (spec 02, The tended hive, Each step 1): each adds `hatch` bees/s to the hatching, at its nursery's warmth, before the brood's strength, Quickening, Ascesis and ♃'s blessing multiply it. */
  nurse: { hatch: 1 / 300 },
  /** The propolis (spec 04, The tended hive; spec 07): the base of the one budget of points buildings and sites may cost in all, beside the points bought and the planets' points. */
  propolis: 1,
  /**
   * The options (spec 07, Settled; The tended hive): at each row's `level`
   * its `planet` grants `grant`, derived from planet time and never lost. ♂'s
   * level 1 grants room for one champion, with no armoury needed.
   */
  options: [
    { planet: 'Mars', level: 1, grant: { type: 'champions', champions: 1 } },
    { planet: 'Sun', level: 3, grant: { type: 'propolis', propolis: 1 } },
    { planet: 'Venus', level: 2, grant: { type: 'kind', kind: 'nectary' } },
    { planet: 'Jupiter', level: 3, grant: { type: 'propolis', propolis: 1 } },
    { planet: 'Sun', level: 6, grant: { type: 'propolis', propolis: 1 } },
    { planet: 'Mercury', level: 4, grant: { type: 'propolis', propolis: 1 } },
    { planet: 'Moon', level: 4, grant: { type: 'propolis', propolis: 1 } },
    { planet: 'Sun', level: 8, grant: { type: 'propolis', propolis: 1 } },
    { planet: 'Saturn', level: 5, grant: { type: 'propolis', propolis: 1 } },
  ] as readonly Option[],
  /** A blessing's step, and its talismans', × this during a focus session of its planet's habit (ADR 0022, *provisional*). */
  own: 1.5,
  /** Somnium's factor (spec 06, The spheres' virtues, *proposed*): a blessing it picks, and that planet's talismans, act at `1 + step × somnium × level` through a breather. ☽'s 3-point talisman reads it too, whether or not the hive holds Somnium (spec 07, #433). */
  somnium: 3,
  /**
   * The spheres' virtues (spec 06, The spheres' virtues, *proposed*): a
   * virtue's rank is 1 at its shell's first defeat and one more at each
   * `every` levels of its planet (3, 6, 9…), Somnium's at most `top`.
   * Regnum's cells are one for each milestone of all credited hours
   * reached, at least 1, the milestones `regnum`, then each double the last.
   * Silentium takes `silentium` steps off her alarm a rank.
   */
  virtues: { every: 3, top: 7, regnum: [10, 25, 50, 100, 200] as readonly number[], silentium: 3 },
  /**
   * The blessings (spec 07, Settled): each planet's factor is
   * `1 + step × level` on the one rate it acts on (`blessings.ts`).
   */
  blessings: { Sun: 0.01, Moon: 0.02, Mercury: 0.02, Venus: 0.02, Mars: 0.02, Jupiter: 0.02, Saturn: 0.02 } as Readonly<Record<Planet, number>>,
  /**
   * The achievements (spec 08, The achievements): each multiplies the one
   * rate it names (a blessing's, `achievements.ts`) by `factor`, for good.
   */
  achievements: [
    { id: 'votum', rate: 'wax', factor: 1.05 },
    { id: 'triplex', rate: 'strike', factor: 1.05 },
    { id: 'iterum', rate: 'harvest', factor: 1.05 },
    { id: 'transitus', rate: 'hatching', factor: 1.05 },
    { id: 'corona', rate: 'breathers', factor: 1.05 },
    { id: 'examen', rate: 'breathers', factor: 1.05 },
    { id: 'opus', rate: 'deposits', factor: 1.05 },
    // The shell's recovery is divided by its rate's factor (`shellRecovery`'s `expansion`).
    { id: 'apertum', rate: 'expansion', factor: 1.05 },
  ] as readonly AchievementRow[],
  /**
   * Strength (spec 05, Made exact #343): a level of any kind adds `adds` of
   * its base, × `1 + adds × level`. A kind's next level costs
   * `first × growth^level` honey, rounded, where `first` is Propylaia's, then
   * Lilith's, and past her Lilith's × `ladder.prices^place` (ADR 0005). An
   * measure of propolis costs `price × growth^bought` × the shell's prices.
   */
  strength: {
    adds: 0.05,
    first: [50, 88] as readonly number[],
    growth: 1.5,
    propolis: { price: 1225, growth: 2.2 },
  },
  /**
   * The front's word (spec 02), in simulated seconds: `Advancing` while ground
   * was gained within `advancing`, `Pushed back` while lost within
   * `pushedBack`, `Stalled` once nothing changed hands for `stalled`.
   */
  frontWord: { advancing: 600, pushedBack: 120, stalled: 600 },
  /**
   * Notches (spec 02, The contest): a struck cell's strike ÷ recovery up to
   * `held` cuts one, up to `slow` two, past it three.
   */
  notches: { held: 1, slow: 3 },
};
