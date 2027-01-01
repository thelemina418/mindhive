import type { AchievementRow } from './achievements';
import type { CellClass } from './formation';
import { ABILITY_TUNING, RESEARCH_TUNING } from './ability-tuning';
import { HERO_TUNING } from './hero-tuning';
import type { BuildingKind, Caste } from './hive-state';
import type { Planet } from './planets';

/**
 * The one table of tunable numbers. Every number the pace runner may tune
 * lives here (ADR 0005's method).
 */
/** A shell's surges (`TUNING.surges`): null for a shell that sends none. */
export interface Surges {
  /** The seconds between two surges at no unrest, and what a step of unrest multiplies them by. */
  readonly every: number;
  readonly quicken: number;
  /** The steps of unrest that add a husk to the one a surge begins with. */
  readonly more: number;
  /** The seconds a husk flies a cell of its way. */
  readonly fly: number;
  /** The wax a husk takes at no unrest, a wall's worth, and what a step of unrest multiplies it by. */
  readonly takes: number;
  readonly harder: number;
  /** The share of its full hold a cell taken back has. */
  readonly back: number;
}

/** A shell's numbers set by play (ADR 0019): its holds, its deposit odds and, where they differ from `TUNING.surges`, the shell's surges. */
export interface Played {
  readonly holds: { readonly base: number; readonly growth: number; readonly heart: number; /** What the shell's Malphas holds × where it is not `demons.malphas`. */ readonly malphas?: number };
  readonly deposits: { readonly x8: number; readonly x4: number };
  /** What an attempt on the shell starts with (spec 09, What lasts): its bees and honey, where they are not `brood.start` and `honey.start`. */
  readonly start?: { readonly bees: number; readonly honey: number };
  readonly surges?: Surges | null;
  /** What the shell's reliquaries' honey is × over Lilith's where it is not `ladder.prices^place`. */
  readonly prices?: number;
}

/** A planet's lever (GLOSSARY.md, Lever; spec 09, The shape): its building and caste, what one bee of the caste does a second before any level (`each`), and what a level of the building (`work`) and of the Heart's cell (`heart`) multiply that by. */
export interface Lever {
  readonly building: BuildingKind;
  readonly caste: Caste;
  readonly each: number;
  readonly work: number;
  readonly heart: number;
}

/** What a class of the shell's cells turns away (GLOSSARY.md, Rating), in percent of the strike and of the magic. */
export interface Ratings {
  readonly strike: number;
  readonly magic: number;
}

export const TUNING = {
  /**
   * The levers (spec 09, Bees; Buildings; Starting numbers), one a planet: a
   * lever is a row of `planets`, and its rules are written once
   * (`levers.ts`, `training.ts`). `each` is honey for a worker, bees hatched
   * for a nurse, building work for a builder, strike for a soldier, wax
   * for a chandler, magic for a melissa and, for a scout, pollen for each its cell holds. The Shrine's cell counts in full
   * (`cells.gives`), since melissae never stand on the front's cells.
   * A building's next level costs `price × priceGrowth^level` honey, the same
   * on every shell; at level n it has room for `room × roomGrowth^(n−1)` of
   * its caste and trains one in `train ÷ trainGrowth^(n−1)` seconds. The
   * planet's free levels count × `own` in a focus session given to it, but
   * never for room. The scouts' work grows least with a level: an ability's price in
   * pollen does not grow as honey's do. `workers` is the share of the bees that stays workers;
   * `queue` is the most bees the training queue holds.
   */
  levers: {
    price: 120,
    priceGrowth: 3.5,
    room: 5,
    roomGrowth: 1.36,
    train: 20,
    trainGrowth: 1.2,
    own: 1.5,
    workers: 0.4,
    queue: 30,
    planets: {
      Sun: { building: 'heart', caste: 'workers', each: 0.1, work: 1.155, heart: 1.07 },
      Venus: { building: 'nursery', caste: 'nurses', each: 0.00012, work: 1.08, heart: 1.07 },
      Jupiter: { building: 'lodge', caste: 'builders', each: 1, work: 1.08, heart: 1.07 },
      Mars: { building: 'armoury', caste: 'soldiers', each: 1, work: 1.08, heart: 1.07 },
      Saturn: { building: 'chandlery', caste: 'chandlers', each: 0.25, work: 1.08, heart: 1.07 },
      Moon: { building: 'shrine', caste: 'melissae', each: 0.9, work: 1.08, heart: 1.16 },
      Mercury: { building: 'dance floor', caste: 'scouts', each: 0.0003, work: 1.05, heart: 1.01 },
    } as Readonly<Record<Planet, Lever>>,
  },
  /** How much faster the hive plays during a breather than in a focus session. */
  breather: 2,
  /**
   * Banking a breather at the end of a focus session (spec 03): its length is
   * this share of the credited time, up to maxSeconds, and
   * none is banked under minCredited seconds credited.
   */
  banking: { share: 1 / 5, maxSeconds: 15 * 60, minCredited: 10 * 60 },
  /**
   * Planet level thresholds, in hours of credited focus time on that planet,
   * the game as built's (progression-map.md, Planets). Beyond the table each
   * gap is one hour longer than the last: 23, 30, 38h…
   */
  planetLevels: [0.5, 1.5, 3, 5, 8, 12, 17] as readonly number[],
  /**
   * ☉'s level thresholds, in hours of all credited focus time (ADR 0011): ☉
   * levels from every session, whichever planet it is given to. Beyond the table each gap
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
   * The page runs its clock at least once a second in view. A gap in it
   * longer than this many seconds is a page that was not running (a dead
   * battery, a crash, a machine asleep), and passes as hidden time (#509).
   */
  stopped: 5 * 60,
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
   * played): their `holds` (`base × growth^depth`, the shell's heart × `heart`) and
   * deposit odds stand in for the ladder's derived entries. Propylaia holds
   * 1,400 × 1.055 a depth (#622), under Lilith's at every depth, its heart ×1.5 and
   * its Malphas ×3: the armoury alone is held at its one edge for most of two hours, and
   * the four buildings together do (#477; #520). An attempt on it starts with 36 bees and the honey for all four
   * first levels, or for two of one. The shell rolls no deposit but its two fixed
   * ones, and sends no surges. Lilith (#480, #622) holds 4,000 × 1.27 a depth, its
   * heart ×1.25: beyond an armoury with no Queen power, and steep enough that
   * no choice of powers bought first runs far ahead of another. The shell's deposits
   * are fixed on its formation (spec 06, Lilith, as played), an attempt on
   * it starts with as much as Propylaia's, four of the five first levels,
   * and its surges are its own: one each 90 s at every unrest, two husks more a
   * step, so its surges ask more wax the more of it is held. Gamaliel (#483, #622) holds
   * 4,500 × 1.52 a depth, its heart ×1.5: a hive comes to it with a power on
   * every building, so it grows several times over each session, and only a
   * climb as steep keeps its last cells from falling in one. The shell rolls its
   * deposits. The shell's surges come each 120 s at every unrest, a husk more a step,
   * and each takes about six times what Lilith's do, against wax laid at three
   * times the rate; two Vepars add a husk each. An attempt on it starts with
   * the honey for three buildings and a second level of one of them. Samael
   * holds 20,000 × 2.9 a depth (#622): with a power on every building and its abilities, only as steep a climb lasts five hours.
   */
  played: {
    propylaia: { holds: { base: 1400, growth: 1.055, heart: 1.5, malphas: 3 }, deposits: { x8: 0, x4: 0 }, start: { bees: 36, honey: 540 }, surges: null, prices: 1 / 1.75 },
    lilith: { holds: { base: 4000, growth: 1.27, heart: 1.25 }, deposits: { x8: 0, x4: 0 }, start: { bees: 36, honey: 540 }, surges: { every: 90, quicken: 1, more: 0.5, fly: 2, takes: 50, harder: 1.25, back: 0.5 } },
    gamaliel: { holds: { base: 4500, growth: 1.52, heart: 1.5 }, deposits: { x8: 0.05, x4: 0.13 }, start: { bees: 36, honey: 780 }, surges: { every: 120, quicken: 1, more: 1, fly: 2, takes: 200, harder: 1.3, back: 0.5 } },
    samael: { holds: { base: 20000, growth: 2.9, heart: 2.5 }, deposits: { x8: 0.05, x4: 0.13 }, start: { bees: 36, honey: 900 }, surges: { every: 180, quicken: 0.98, more: 1, fly: 2, takes: 6000, harder: 1.35, back: 0.5 } },
    'aarab-zaraq': { holds: { base: 1e5, growth: 4.4, heart: 2.5 }, deposits: { x8: 0.05, x4: 0.13 }, start: { bees: 36, honey: 900 }, surges: { every: 180, quicken: 0.98, more: 1, fly: 2, takes: 6e4, harder: 1.9, back: 0.5 } },
    thagirion: { holds: { base: 1e6, growth: 7.4, heart: 2.5 }, deposits: { x8: 0.05, x4: 0.13 }, start: { bees: 36, honey: 900 }, surges: { every: 180, quicken: 0.98, more: 1, fly: 2, takes: 5e5, harder: 2.1, back: 0.5 } },
    golachab: { holds: { base: 1e7, growth: 7.4, heart: 2.5 }, deposits: { x8: 0.05, x4: 0.13 }, start: { bees: 36, honey: 900 }, surges: { every: 180, quicken: 0.98, more: 1, fly: 2, takes: 2e7, harder: 2.2, back: 0.5 } },
    ghagsheblah: { holds: { base: 1e8, growth: 5.8, heart: 2.5 }, deposits: { x8: 0.05, x4: 0.13 }, start: { bees: 36, honey: 900 }, surges: { every: 180, quicken: 0.98, more: 1, fly: 2, takes: 1e8, harder: 1.9, back: 0.5 } },
  } as Readonly<Record<string, Played>>,
  /**
   * Surges (spec 09, Push back): what every shell's past Gamaliel derive from
   * (`ladder.surges`, `shells.ts`) until the shell's own numbers say otherwise, as
   * Lilith's and Gamaliel's do; Propylaia sends none (`played`). A shell's
   * heart sends one every `every` seconds × `quicken` a step of unrest, of one
   * husk and one more each `more` steps (under 1, more than one a step), no
   * more than the cells they may strike; a husk flies `fly` seconds a cell of the way and takes
   * `takes` wax × `harder` a step; a cell with less is the shell's again at `back`
   * of its full hold.
   */
  surges: { every: 360, quicken: 0.92, more: 2, fly: 2, takes: 40, harder: 1.15, back: 0.5 } as Surges,
  /**
   * Wax (spec 09, Push back), one set for every shell: a cell of the front
   * holds `walls` walls, each the wax one husk takes at its unrest now, and
   * one just taken starts with `taken` of them. A wax costs `honey` honey ×
   * `dearer` a step of the shell's unrest, as it is laid. `All` the chandlers are
   * `all` for each cell the shell's surges may strike: more mostly wait at walls that
   * stand.
   */
  wax: { walls: 3, taken: 1, honey: 1.5, dearer: 1.12, all: 2 },
  /**
   * Demons (spec 02, Demons; spec 09, Demons): a Malphas holds
   * ×`malphas`; `bael` soldiers have places at each edge into a Bael;
   * the shell's cells beside a Buer recover ×`buer`. A Halphas sends a husk every
   * `halphas` × the shell's heart's seconds, a Vepar one with every surge;
   * Amdusias raises its unrest `amdusias` steps while it stands within
   * `rouses` cells of the hive's ground; Valefor's deposit
   * gives × `valefor` its honey; Focalor's cells count × `focalor` of their
   * levels; Raum's building counts `raum` levels lower; Vinea's cells hold
   * `vinea` walls fewer. `near` is how many cells those two
   * reach; Halphas, Valefor and Raum wake once the hive's front
   * comes within `wakes`.
   */
  demons: { malphas: 1.5, bael: 1, buer: 2, halphas: 2, amdusias: 2, valefor: 0.5, focalor: 0.5, raum: 3, vinea: 1, near: 2, rouses: 3, wakes: 3 },
  /**
   * The ladder (spec 06, Shells; #308): each named shell's holds over
   * `holds.shell` and its growth of hold a depth along the ground, one entry
   * a place, Propylaia first, then Lilith to Thaumiel (`SHELLS`), so each is set
   * for its formation; Choronzon holds × `abyss.holds` besides. Shell 11
   * holds Thaumiel's × `numbered.holds`, each numbered shell after its
   * × `numbered.step` more a place, and each grows by `numbered.growth` a
   * depth, gentler, since its heart lies deeper. Each
   * shell's hold beside the Heart is harder than the last's
   * (`shells.test.ts`). Past Gha'agsheblah these stand in until #490: each place ×
   * 1,000, about what a bounty's powers multiply a hive by, or it would run up the ladder in one session.
   * What the shell's reliquaries pay in honey past Lilith is Lilith's × `prices^place`
   * (Lilith 0). Past Lilith its surges
   * come `surges.every^place` further apart and its husks take
   * `surges.takes^place` more wax than `TUNING.surges` (`shells.ts`, `derivedSurges`).
   */
  ladder: {
    holds: [0.4283, 0.4489, 0.05572, 0.05768, 1e1, 1e4, 1e7, 1e10, 1e13, 1e16, 1e19, 1e22] as readonly number[],
    growth: [1.2, 1.2253, 1.125, 1.09766, 3, 3, 3, 2.6, 1.8, 2.2, 2, 1.8] as readonly number[],
    numbered: { holds: 1000, step: 1.1, growth: 1.6 },
    prices: 1.35,
    surges: { every: 1.2, takes: 1 },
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
   * The bounty (spec 09, What lasts): a shell's first defeat pays
   * `base × growth^place` royal jelly (Lilith's place 0), each later defeat of
   * it the first × `repeat^k` after k before, rounded to whole jelly; a
   * defeat under vow levels not yet fulfilled on the shell pays the first in full,
   * once for each. Propylaia's, at place −1, is 15: three first levels of the
   * Queen powers on offer.
   */
  bounty: { base: 30, growth: 2, repeat: 0.25 },
  /** The place of the last hollow open in early access, Mellivora's (#630); those past it are closed but to a save already there (`reach`). The pace runner climbs past it (`wholeLadder`). */
  early: { ends: 6 },
  /**
   * The Abyss (spec 08, Choronzon and the supernal shells): Choronzon holds
   * × `holds` over its place, and its first bounty is × `bounty` over what its
   * place pays (the burst past the Abyss), later defeats reduced from that.
   */
  abyss: { bounty: 3, holds: 1.3 },
  /**
   * Reliquaries (spec 06, Between shells; *proposed*): `count` a shell, the
   * first entry Lilith's and the second every shell's after (Propylaia has
   * none); a reliquary's first take ever pays `jelly` × the shell's first
   * bounty, at least 1, and every later take the honey raising a building to
   * level `level` takes (`levers.price`), × its prices.
   */
  reliquary: { count: [2, 3] as readonly number[], jelly: 0.1, level: 3 },
  /** A shell's first completion (spec 06, Between shells; *proposed*): `jelly` × the shell's first bounty. */
  completion: { jelly: 0.5 },
  /**
   * The Queen powers (spec 09, What lasts), one a lever: each level
   * multiplies the lever by `gives` and costs `price` royal jelly, ×
   * `growth` for each level of that power held, rounded. The one over a new
   * hive's honey costs the same, and multiplies it by `stores`.
   */
  queen: { price: 5, growth: 1.6, gives: 3, stores: 10 },
  /** The slot for a second hive (spec 09, The second hive; #602): the royal jelly it costs, once. A first guess. */
  second: { price: 45 },
  /**
   * The vow (`vows.ts`; #623): `demons` more stand at its first level and
   * again at its fourth; the shell's unrest starts `unrest` steps higher; its
   * ground recovers × `recovery`; and a fallen demon comes back after
   * `returns` seconds, unless the hive holds every cell beside it. A level
   * pays `pays` of the first bounty at the place the shell then holds as.
   */
  vows: { demons: 2, unrest: 4, recovery: 1.5, returns: 300, pays: 0.5 },
  /**
   * The brood (spec 09, Bees): an attempt starts with `start` bees, all of
   * them workers, unless the shell has its own (`played`), and grows by `hatch` bees/s before the
   * nurses add theirs. Nothing caps it.
   */
  brood: { start: 12, hatch: 0.003 },
  /** The honey an attempt starts with at its first tending unless the shell has its own (`played`). */
  honey: { start: 160 },
  /** Places (spec 09, Bees): so many bees work in full at one spot, workers and builders at a held cell, soldiers at an edge of the front, chandlers at a cell of it, melissae at a cell of the shell's and scouts at a pollen cell. */
  places: { workers: 4, builders: 2, soldiers: 4, chandlers: 3, melissae: 8, scouts: 3 },
  /** Magic (spec 09, The two arms): how many cells deep into the shell's ground melissae work, from the hive's, and `All` the melissae, so many for each cell of its front, or this share of the hive's bees where that is more: past both they would mostly crowd, and take the soldiers' and builders' share. */
  magic: { deep: 2, all: 2, share: 1 / 16 },
  /**
   * Pollen (spec 09, Pollen and abilities; #485): a pollen cell holds `store` ×
   * `growth` a depth, × `off` two cells or more off the road to the shell's
   * heart, and gives it up as it is taken; `share` of the shell's cells are
   * one where its formation draws none; scouts fly `reach` cells from the
   * hive's ground.
   */
  pollen: { store: 3, growth: 1.08, off: 2, share: 0.16, reach: 2 },
  /** The shell's classes of ground (spec 09, The two arms): the percentage of strike and of magic a cell of each turns away. */
  classes: {
    plain: { strike: 0, magic: 0 },
    stone: { strike: 0, magic: 90 },
    veiled: { strike: 90, magic: 0 },
    bulwark: { strike: 25, magic: 97 },
    shrouded: { strike: 97, magic: 25 },
    guarded: { strike: 50, magic: 50 },
  } as Readonly<Record<CellClass, Ratings>>,
  /** Crowding (spec 09, Bees; Honey): a bee past the places does `does` of what one in them does; workers crowd the `richest` richest cells. */
  crowd: { does: 0.25, richest: 7 },
  /**
   * A held cell's levels (spec 09, Cells), without end: its first takes
   * `work` builder-seconds and each after `dearer` × the last; each
   * multiplies whatever happens on the cell by `gives` (the Heart's cell
   * every caste's work too, by its lever's `heart`); and a cell the shell takes keeps
   * `kept` of them, rounded down.
   */
  cells: { gives: 1.16, work: 300, dearer: 1.55, kept: 0.5 },
  /** Builders (spec 09, Cells): they raise the `cells` lowest held cells, a cell of the priority counted `ahead` levels lower. */
  builders: { cells: 6, ahead: 4 },
  /**
   * Works (spec 09, Works): the hive may have one for each `each` levels
   * raised of the Lodge; one asks `asks` × the builders' work its cell's next
   * level does. A Granary adds `granary` workers' places, a Gatehouse
   * multiplies the soldiers' at its edges by `gatehouse`, and a bee crowding
   * at either does `crowd`, not `crowd.does`; soldiers strike
   * `onager` cells farther from an Onager; wax is laid × `trench` as fast on a
   * Trench; melissae reach `spire` cells deeper from a Spire; magic is × `gives`
   * on the shell's cells within `near` of an Obelisk.
   */
  works: { each: 3, asks: 2, granary: 8, gatehouse: 2, crowd: 0.5, trench: 2, onager: 1, spire: 1, obelisk: { near: 2, gives: 1.5 } },
  /** Heroes (spec 09, Heroes; ADR 0039): `hero-tuning.ts`'s. */
  heroes: HERO_TUNING,
  /** The abilities (spec 09, Pollen and abilities): `ability-tuning.ts`'s. */
  abilities: ABILITY_TUNING,
  /** Research (spec 09, Research; #716): `ability-tuning.ts`'s. */
  research: RESEARCH_TUNING,
  /** Recovery (spec 02, The tended hive, Each step 5): the shell's cells recover `shell` of their full hold per second, up to it. The hive's cells recover nothing: wax keeps them (spec 09, Push back). */
  recovery: { shell: 0.0025 },
  /**
   * A comb (spec 04, Combs; spec 09, Cells): a held deposit's own
   * build-up, from level 0 with no top. Its level 1 asks `asks` workers and
   * each level after `dearer` × the last, rounded; each multiplies the
   * deposit's honey by `honey`. The same on every shell.
   */
  comb: { asks: 5, dearer: 2.6, honey: 1.3 },
  /** Regnum's milestones (spec 06, Virtues, *proposed*): it begins an attempt on one cell for each milestone of all credited hours reached, at least 1, and past these each is double the last. */
  regnum: [10, 25, 50, 100, 200] as readonly number[],
  /**
   * The achievements (spec 08, The achievements): each multiplies the one
   * rate it names (`achievements.ts`) by `factor`, for good.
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
   * The front's word (spec 02), in simulated seconds: `Advancing` while ground
   * was gained within `advancing`, `Pushed back` while lost within
   * `pushedBack`, `Stalled` once nothing changed hands for `stalled`.
   */
  frontWord: { advancing: 600, pushedBack: 120, stalled: 600 },
  /** A stalled front names the building to raise, as far as so many levels up (#525): past that it is ground and not a level the hive wants. */
  stall: { levels: 9 },
  /**
   * Notches (spec 02, The contest): a struck cell's strike ÷ recovery up to
   * `held` cuts one, up to `slow` two, past it three.
   */
  notches: { held: 1, slow: 3 },
};
