/**
 * Rectification (spec 07, #46): a planet or sign whose averse shell has
 * fallen in this hive is rectified until the swarm. A rectified sign's levels
 * count for a multiple in both of its effects, its ruler's multiplier and its
 * element's honey bonus; a rectified planet's multiplier, taken once on every
 * route through its glyphs (ADR 0004), is multiplied. Derived from the hive's
 * fallen shells, so nothing is saved and a swarm clears it with the hive
 * (ADR 0002). Pure.
 */
import { TUNING } from './catalogue';
import type { Hive, Planet } from './hive';
import { fallenShells, fallenSignShells, type ShellPlanet } from './shells';
import type { Sign, SignLevels } from './state';

type Shelled = Pick<Hive, 'shells' | 'signShells' | 'cells'>;

/** Whether `planet` is rectified in this hive: its planetary shell laid and fallen. Never ♄, which has no shell. */
export const planetRectified = (hive: Shelled, planet: Planet): boolean => fallenShells(hive).includes(planet as ShellPlanet);

/** Whether `sign` is rectified in this hive: its zodiacal shell laid and fallen. */
export const signRectified = (hive: Shelled, sign: Sign): boolean => fallenSignShells(hive).includes(sign);

/** The factor on `planet`'s multiplier in this hive: `TUNING.rectified.planet` once rectified, else 1. */
export const planetRectification = (hive: Shelled, planet: Planet): number => (planetRectified(hive, planet) ? TUNING.rectified.planet : 1);

/** The levels per hive and sign levels, so the same two objects always give the same one (the rates' cache is keyed by it). */
const levels = new WeakMap<object, WeakMap<SignLevels, SignLevels>>();

/**
 * The sign levels as they count in this hive: each rectified sign's ×
 * `TUNING.rectified.sign`, the rest as bought. `zodiac` itself when no sign is
 * rectified. What a level costs, and what reveals a sign's decans, read the
 * levels bought, never these.
 */
export function rectifiedLevels(hive: Shelled, zodiac: SignLevels): SignLevels {
  const fallen = fallenSignShells(hive);
  if (fallen.length === 0) return zodiac;
  let byZodiac = levels.get(hive);
  if (!byZodiac) levels.set(hive, (byZodiac = new WeakMap()));
  let counted = byZodiac.get(zodiac);
  if (!counted) {
    counted = { ...zodiac, ...Object.fromEntries(fallen.map((sign) => [sign, (zodiac[sign] ?? 0) * TUNING.rectified.sign])) };
    byZodiac.set(zodiac, counted);
  }
  return counted;
}
