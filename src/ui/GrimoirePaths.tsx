import { PATHS, PLANET_SYMBOL, type PathName, type Planet } from '../engine/engine';
import type { Entry } from './Grimoire';
import { endLabel } from './format';

/**
 * The entry for a path with the Heart as one end (spec 08): what makes it
 * active, and its effect sentence as the Inspector shows it.
 */
const fromTheHeart = (path: 'Beth' | 'Gimel', planet: Planet, after: string): Entry => {
  const { letter, trump, effect } = PATHS[path];
  const symbol = PLANET_SYMBOL[planet];
  return {
    title: `${letter} ${path}`,
    body: `${path}, the ${trump}, joins the Heart to ${symbol}. It is active while a ${symbol} glyph touches the Heart: beside it, or joined to it by Conduits alone. It is stronger the more ${symbol} glyphs touch it. ${effect}, scaled by its strength. ${after}`,
  };
};

/**
 * The entry for a path with the Supernals cell as one end (spec 08, #57):
 * what makes it active, and its effect sentence as the Inspector shows it.
 */
const fromTheSupernals = (path: 'Daleth' | 'Heh' | 'Vav', planet: Planet, after: string): Entry => {
  const { letter, trump, effect } = PATHS[path];
  const symbol = PLANET_SYMBOL[planet];
  return {
    title: `${letter} ${path}`,
    body: `${path}, the ${trump}, joins the Supernals to ${symbol}. It is active while a ${symbol} glyph touches the Supernals cell: on it, beside it, or joined to it by Conduits alone. It is stronger the more ${symbol} glyphs touch it. ${effect}, scaled by its strength. ${after}`,
  };
};

const aleph = (): Entry => {
  const { letter, trump, effect } = PATHS.Aleph;
  return {
    title: `${letter} Aleph`,
    body: `Aleph, the ${trump}, joins the Heart to the Supernals. It is active while Conduits alone join the Heart to the Supernals cell, a run across the rings. ${effect}. It makes no honey: it acts only on the Spirit the Heart gives the Stone.`,
  };
};

/**
 * The entry for a path with ring 5 as one end (spec 08, #58): what makes it
 * active, and its effect sentence as the Inspector shows it.
 */
const toRing5 = (path: 'Tav' | 'Shin' | 'Qoph', planet: Planet, after: string): Entry => {
  const { letter, trump, effect } = PATHS[path];
  const symbol = PLANET_SYMBOL[planet];
  return {
    title: `${letter} ${path}`,
    body: `${path}, the ${trump}, joins ${symbol} to ring 5, the hive's rim. It is active while a ${symbol} glyph touches ring 5: on a ring-5 cell other than the Supernals cell, or joined to one by Conduits alone. It is stronger the more ${symbol} glyphs touch it. ${effect}, scaled by its strength. ${after}`,
  };
};

/**
 * The entry for a path between two planets (spec 14): its letter, trump and
 * ends, what makes it active, and its effect sentence as the Inspector shows it.
 */
const betweenPlanets = (path: PathName): Entry => {
  const { letter, trump, effect, ends } = PATHS[path];
  return {
    title: `${letter} ${path}`,
    body: `${path}, the ${trump}, joins ${endLabel(ends[0])} to ${endLabel(ends[1])}. It is active while a glyph of one touches a glyph of the other: beside it, or joined to it by Conduits alone. It is stronger the more such touching pairs the hive holds. ${effect}, scaled by its strength.`,
  };
};

/** The paths between two planets, Nigredo's, Albedo's and Citrinitas's. */
const PLANET_PATHS = ['Samekh', 'Ayin', 'Nun', 'Resh', 'Tzaddi', 'Peh', 'Teth', 'Lamed', 'Yod', 'Kaph', 'Mem', 'Zain', 'Cheth'] as const;

/** The Rubedo paths' entries, each with an anchor for an end. */
const RUBEDO_PATH_ENTRIES = {
  Beth: fromTheHeart('Beth', 'Saturn', 'A crystal still multiplies a route once, as before.'),
  Gimel: fromTheHeart('Gimel', 'Sun', 'It acts on Spirit only, once on each route, as the Spirit enters the Heart.'),
  Aleph: aleph(),
  Daleth: fromTheSupernals('Daleth', 'Saturn', 'A route still takes one crystal factor, however many crystals it passes.'),
  Heh: fromTheSupernals('Heh', 'Sun', 'Every source in the hive emits more, once, as its qi sets out.'),
  Vav: fromTheSupernals('Vav', 'Jupiter', 'A route still takes Zeus’s factor once, however many Zeuses it passes.'),
  Tav: toRing5('Tav', 'Moon', 'The qi that fixes it is the same: the route loses no more.'),
  Shin: toRing5('Shin', 'Mercury', 'Only a target on ring 5 counts more; what flows on is the same.'),
  Qoph: toRing5('Qoph', 'Venus', 'Glyphs inside ring 5 are drained as before.'),
} as const satisfies Record<'Beth' | 'Gimel' | 'Aleph' | 'Daleth' | 'Heh' | 'Vav' | 'Tav' | 'Shin' | 'Qoph', Entry>;

/** Every path's own entry (spec 14), each revealed when its path is first active. */
export const PATH_ENTRIES: Readonly<Record<PathName, Entry>> = {
  ...(Object.fromEntries(PLANET_PATHS.map((p) => [p, betweenPlanets(p)])) as Record<(typeof PLANET_PATHS)[number], Entry>),
  ...RUBEDO_PATH_ENTRIES,
};
