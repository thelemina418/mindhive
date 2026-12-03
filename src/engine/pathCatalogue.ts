/**
 * The path catalogue: the Tree's paths, their ends and their effects. Its
 * numbers come from TUNING (tuning.ts). Re-exported by catalogue.ts.
 */
import type { Planet } from './hive';
import type { BuiltArc } from './catalogue';
import { TUNING } from './tuning';
import { arcReached } from './arc';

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
  /** The arc whose paths it is among (GLOSSARY, Path names): the paths strip shows it from then on. */
  readonly arc: BuiltArc;
  /** The first arc in which the path can be active; absent, any arc. */
  readonly from?: BuiltArc;
  readonly letter: string;
  readonly trump: string;
  /** Its one-sentence effect, the base number written in. */
  readonly effect: string;
  /** The base number, from TUNING.paths. */
  readonly base: number;
  /**
   * Whether its effect changes the honey made: at emission, along the route,
   * at the Heart, by what is diverted from it, or by the Tide released as
   * honey (Samekh, Tav). The rest act on conquest, the breather or the Stone.
   */
  readonly honey: boolean;
}

/** A share as a whole percentage: 0.5 → `50%`. */
export const percent = (share: number): string => `${Math.round(share * 100)}%`;

/** The paths, in the order they are reported (mechanics-nigredo.md, Paths). */
export const PATHS: Readonly<Record<PathName, PathInfo>> = {
  Samekh: {
    ends: ['Sun', 'Moon'],
    arc: 'Nigredo',
    letter: 'ס',
    trump: 'Temperance',
    effect: `Tide releases ×${TUNING.paths.Samekh}`,
    base: TUNING.paths.Samekh,
    honey: true,
  },
  Ayin: {
    ends: ['Sun', 'Mercury'],
    arc: 'Nigredo',
    letter: 'ע',
    trump: 'Devil',
    effect: `Sol emission +${percent(TUNING.paths.Ayin)}`,
    base: TUNING.paths.Ayin,
    honey: true,
  },
  Nun: {
    ends: ['Sun', 'Venus'],
    arc: 'Nigredo',
    letter: 'נ',
    trump: 'Death',
    effect: `Stranded qi decays into the nearest route at ${percent(TUNING.paths.Nun)}`,
    base: TUNING.paths.Nun,
    honey: true,
  },
  Resh: {
    ends: ['Mercury', 'Moon'],
    arc: 'Nigredo',
    letter: 'ר',
    trump: 'Sun',
    effect: `Breather length +${percent(TUNING.paths.Resh)}`,
    base: TUNING.paths.Resh,
    honey: false,
  },
  Tzaddi: {
    ends: ['Venus', 'Moon'],
    arc: 'Nigredo',
    letter: 'צ',
    trump: 'Star',
    effect: `Conquest diversion +${TUNING.paths.Tzaddi} points`,
    base: TUNING.paths.Tzaddi,
    honey: true,
  },
  // Peh's base (1, the whole drain ignored) is written as "ignores its drain".
  Peh: {
    ends: ['Mercury', 'Venus'],
    arc: 'Nigredo',
    letter: 'פ',
    trump: 'Tower',
    effect: 'Qi entering a qliphah ignores its drain',
    base: TUNING.paths.Peh,
    honey: false,
  },
  // The five Albedo paths (mechanics-albedo.md, Paths): conquest on ♂'s, reach and rings on ♃'s.
  Teth: {
    ends: ['Jupiter', 'Mars'],
    arc: 'Albedo',
    letter: 'ט',
    trump: 'Strength',
    effect: `Qi diverted into the outer ring counts +${percent(TUNING.paths.Teth)}`,
    base: TUNING.paths.Teth,
    honey: false,
  },
  Lamed: {
    ends: ['Mars', 'Sun'],
    arc: 'Albedo',
    letter: 'ל',
    trump: 'Justice',
    effect: `Locked qliphoth take other qi at ${percent(TUNING.paths.Lamed)}`,
    base: TUNING.paths.Lamed,
    honey: false,
  },
  Yod: {
    ends: ['Jupiter', 'Sun'],
    arc: 'Albedo',
    letter: 'י',
    trump: 'Hermit',
    effect: `Sources emit +${percent(TUNING.paths.Yod)} per ring from the Heart`,
    base: TUNING.paths.Yod,
    honey: true,
  },
  Kaph: {
    ends: ['Jupiter', 'Venus'],
    arc: 'Albedo',
    letter: 'כ',
    trump: 'Wheel of Fortune',
    effect: `Qliphoth in the outer ring drain ${percent(TUNING.paths.Kaph)} less`,
    base: TUNING.paths.Kaph,
    honey: true,
  },
  Mem: {
    ends: ['Mars', 'Mercury'],
    arc: 'Albedo',
    letter: 'מ',
    trump: 'Hanged Man',
    effect: `A conquest weakens each qliphah beside it by ${percent(TUNING.paths.Mem)}`,
    base: TUNING.paths.Mem,
    honey: false,
  },
  // The Citrinitas paths joining ♄ (mechanics-citrinitas.md, Paths): crystals on ☉'s, conquest on ♂'s.
  Zain: {
    ends: ['Saturn', 'Sun'],
    arc: 'Citrinitas',
    letter: 'ז',
    trump: 'Lovers',
    effect: `A crystal’s factor +${TUNING.paths.Zain}`,
    base: TUNING.paths.Zain,
    honey: true,
  },
  Cheth: {
    ends: ['Saturn', 'Mars'],
    arc: 'Citrinitas',
    letter: 'ח',
    trump: 'Chariot',
    effect: `Qi diverted counts +${percent(TUNING.paths.Cheth)} against resistance`,
    base: TUNING.paths.Cheth,
    honey: false,
  },
  // The Rubedo paths joining Kether, the Heart (mechanics-rubedo.md, Paths): crystals on ♄'s, Spirit at the Heart on ☉'s.
  Beth: {
    ends: ['Kether', 'Saturn'],
    arc: 'Rubedo',
    from: 'Rubedo',
    letter: 'ב',
    trump: 'Magician',
    effect: `Qi leaving a crystal is drained ${percent(TUNING.paths.Beth)} less`,
    base: TUNING.paths.Beth,
    honey: true,
  },
  Gimel: {
    ends: ['Kether', 'Sun'],
    arc: 'Rubedo',
    from: 'Rubedo',
    letter: 'ג',
    trump: 'High Priestess',
    effect: `Spirit reaching the Heart +${percent(TUNING.paths.Gimel)}`,
    base: TUNING.paths.Gimel,
    honey: true,
  },
  // The Rubedo paths joining Chokmah, a glyph on the Supernals cell (mechanics-rubedo.md, Paths): the Stone on
  // Aleph's, crystals on ♄'s, emission on ☉'s, Zeus's ring on ♃'s.
  Aleph: {
    ends: ['Kether', 'Chokmah'],
    arc: 'Rubedo',
    from: 'Rubedo',
    letter: 'א',
    trump: 'Fool',
    effect: `The Stone fills +${percent(TUNING.paths.Aleph)}`,
    base: TUNING.paths.Aleph,
    honey: false,
  },
  Daleth: {
    ends: ['Chokmah', 'Saturn'],
    arc: 'Rubedo',
    from: 'Rubedo',
    letter: 'ד',
    trump: 'Empress',
    effect: `A crystal’s factor +${TUNING.paths.Daleth} per further crystal`,
    base: TUNING.paths.Daleth,
    honey: true,
  },
  Heh: {
    ends: ['Chokmah', 'Sun'],
    arc: 'Rubedo',
    from: 'Rubedo',
    letter: 'ה',
    trump: 'Emperor',
    effect: `Sources emit +${percent(TUNING.paths.Heh)}`,
    base: TUNING.paths.Heh,
    honey: true,
  },
  Vav: {
    ends: ['Chokmah', 'Jupiter'],
    arc: 'Rubedo',
    from: 'Rubedo',
    letter: 'ו',
    trump: 'Hierophant',
    effect: `Zeus’s factor +${TUNING.paths.Vav}`,
    base: TUNING.paths.Vav,
    honey: true,
  },
  // The Rubedo paths to Malkuth, ring 5 (mechanics-rubedo.md, Paths): Tide on ☽'s, conquest on ring 5 on ☿'s, drain on ♀'s.
  Tav: {
    ends: ['Moon', 'Malkuth'],
    arc: 'Rubedo',
    from: 'Rubedo',
    letter: 'ת',
    trump: 'Universe',
    effect: `Tide fixed +${percent(TUNING.paths.Tav)}`,
    base: TUNING.paths.Tav,
    honey: true,
  },
  Shin: {
    ends: ['Mercury', 'Malkuth'],
    arc: 'Rubedo',
    from: 'Rubedo',
    letter: 'ש',
    trump: 'Judgement',
    effect: `Qi diverted into ring 5 counts +${percent(TUNING.paths.Shin)}`,
    base: TUNING.paths.Shin,
    honey: false,
  },
  Qoph: {
    ends: ['Venus', 'Malkuth'],
    arc: 'Rubedo',
    from: 'Rubedo',
    letter: 'ק',
    trump: 'Moon',
    effect: `Qi leaving a ring-5 glyph is drained ${percent(TUNING.paths.Qoph)} less`,
    base: TUNING.paths.Qoph,
    honey: true,
  },
};

/** The paths of `arc` and every arc before it, in PATHS order: what the paths strip shows. */
export const arcPaths = (arc: BuiltArc): PathName[] =>
  (Object.keys(PATHS) as PathName[]).filter((p) => arcReached(arc, PATHS[p].arc));

/** Whether `x` names a path. */
export const isPath = (x: unknown): x is PathName => typeof x === 'string' && Object.hasOwn(PATHS, x);
