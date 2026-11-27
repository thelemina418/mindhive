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
 * The entry for a path with ring 5 as one end (spec 08): what makes it
 * active, and its effect sentence as the Inspector shows it.
 */
const toRing5 = (path: 'Tav' | 'Shin' | 'Qoph', planet: Planet, after: string): Entry => {
  const { letter, trump, effect } = PATHS[path];
  const symbol = PLANET_SYMBOL[planet];
  return {
    title: `${letter} ${path}`,
    body: `${path}, the ${trump}, joins ${symbol} to ring 5, the hive's rim. It is active while one chain holds a ${symbol} glyph and another glyph on ring 5, not on the Supernals cell, and stronger the more such pairs it holds. ${effect}, scaled by its strength. ${after}`,
  };
};

/** The Rubedo paths' entries, each revealed when its path is first active. */
export const RUBEDO_PATH_ENTRIES = {
  Beth: fromTheHeart('Beth', 'Saturn', 'A crystal still multiplies a route once, as before.'),
  Gimel: fromTheHeart('Gimel', 'Sun', 'It acts on Spirit only, once on each route, as the Spirit enters the Heart.'),
  Tav: toRing5('Tav', 'Moon', 'The qi that fixes it is the same: the route loses no more.'),
  Shin: toRing5('Shin', 'Mercury', 'Only a target on ring 5 counts more; what flows on is the same.'),
  Qoph: toRing5('Qoph', 'Venus', 'Glyphs inside ring 5 are drained as before.'),
} as const satisfies Record<'Beth' | 'Gimel' | 'Tav' | 'Shin' | 'Qoph', Entry>;
