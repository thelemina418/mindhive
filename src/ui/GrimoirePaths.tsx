import { PATHS, PLANET_SYMBOL, type Planet } from '../engine/engine';
import type { Entry } from './Grimoire';

/**
 * The entry for a path with the Heart as one end (spec 08): what makes it
 * active, and its effect sentence as the Inspector shows it.
 */
const fromTheHeart = (path: 'Beth' | 'Gimel', planet: Planet, after: string): Entry => {
  const { letter, trump, effect } = PATHS[path];
  const symbol = PLANET_SYMBOL[planet];
  return {
    title: `${letter} ${path}`,
    body: `${path}, the ${trump}, joins the Heart to ${symbol}. It is active while a chain of glyphs that borders the Heart holds a ${symbol} glyph, and stronger the more ${symbol} glyphs that chain holds. ${effect}, scaled by its strength. ${after}`,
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
    body: `${path}, the ${trump}, joins the Supernals to ${symbol}. It is active while a glyph on the Supernals cell is in one chain with a ${symbol} glyph, and stronger the more ${symbol} glyphs that chain holds. ${effect}, scaled by its strength. ${after}`,
  };
};

const aleph = (): Entry => {
  const { letter, trump, effect } = PATHS.Aleph;
  return {
    title: `${letter} Aleph`,
    body: `Aleph, the ${trump}, joins the Heart to the Supernals. It is active while the chain of glyphs that borders the Heart reaches a glyph on the Supernals cell. ${effect}. It makes no honey: it acts only on the Spirit the Heart gives the Stone.`,
  };
};

/** The Rubedo paths' entries, each revealed when its path is first active. */
export const RUBEDO_PATH_ENTRIES = {
  Beth: fromTheHeart('Beth', 'Saturn', 'A crystal still multiplies a route once, as before.'),
  Gimel: fromTheHeart('Gimel', 'Sun', 'It acts on Spirit only, once on each route, as the Spirit enters the Heart.'),
  Aleph: aleph(),
  Daleth: fromTheSupernals('Daleth', 'Saturn', 'A route still takes one crystal factor, however many crystals it passes.'),
  Heh: fromTheSupernals('Heh', 'Sun', 'Every source in the hive emits more, once, as its qi sets out.'),
  Vav: fromTheSupernals('Vav', 'Jupiter', 'A route still takes Zeus’s factor once, however many Zeuses it passes.'),
} as const satisfies Record<'Beth' | 'Gimel' | 'Aleph' | 'Daleth' | 'Heh' | 'Vav', Entry>;
