/**
 * The averse shells (spec 07, #35, #45): eighteen named greater qliphoth in
 * every Citrinitas hive. Six planetary shells on ring 4's corners, each the
 * averse of a planet but ♄, whose averse, Satariel, is its sanctum; twelve
 * zodiacal shells, each the averse of a sign, on rings 3 and 4. In every
 * rule but their names, and the planetary shells' resistance, they are
 * ordinary qliphoth.
 */
import type { CellKey, Hive, Planet } from './hive';
import type { Sign } from './state';

/** A planet with an averse shell: every planet but ♄, whose averse is its sanctum. */
export type ShellPlanet = Exclude<Planet, 'Saturn'>;

/** The averse shells in the order of the spheres outward, the order their resistance rises in. They fall in whatever order the hive reaches them (#44). */
export const SHELLS: readonly { readonly planet: ShellPlanet; readonly name: string }[] = [
  { planet: 'Moon', name: 'Gamaliel' },
  { planet: 'Mercury', name: 'Samael' },
  { planet: 'Venus', name: "A'arab Zaraq" },
  { planet: 'Sun', name: 'Thagirion' },
  { planet: 'Mars', name: 'Golachab' },
  { planet: 'Jupiter', name: 'Gamchicoth' },
];

/** ♄'s averse, which names its sanctum. */
export const SATURN_AVERSE = 'Satariel';

/** The averse shell's name of `planet`. */
export const shellName = (planet: ShellPlanet): string => SHELLS.find((s) => s.planet === planet)!.name;

/** The planet whose averse shell this hive laid on `k`, or null. */
export function shellAt(hive: Pick<Hive, 'shells'>, k: CellKey): ShellPlanet | null {
  return SHELLS.find((s) => hive.shells[s.planet] === k)?.planet ?? null;
}

/** Whether `planet`'s shell, laid in this hive, still stands: its cell still sealed. */
export const standing = (hive: Pick<Hive, 'shells' | 'cells'>, planet: ShellPlanet): boolean => {
  const k = hive.shells[planet];
  return k !== undefined && hive.cells[k]?.kind === 'sealed';
};

/** The planets whose shells this hive laid and has conquered, in the order of the spheres. Empty in a hive with no shells. */
export const fallenShells = (hive: Pick<Hive, 'shells' | 'cells'>): readonly ShellPlanet[] =>
  SHELLS.filter((s) => hive.shells[s.planet] !== undefined && !standing(hive, s.planet)).map((s) => s.planet);

/** The first shell, in the order of the spheres, still standing in this hive, or null when none remains (or none was laid). */
export const nextShell = (hive: Pick<Hive, 'shells' | 'cells'>): ShellPlanet | null =>
  SHELLS.find((s) => standing(hive, s.planet))?.planet ?? null;

/** The zodiacal shells (#45), in zodiac order: the averse of each sign. */
export const SIGN_SHELLS: readonly { readonly sign: Sign; readonly name: string }[] = [
  { sign: 'Aries', name: "Ba'airiron" },
  { sign: 'Taurus', name: 'Adimiron' },
  { sign: 'Gemini', name: 'Tzalalimiron' },
  { sign: 'Cancer', name: 'Shichiriron' },
  { sign: 'Leo', name: 'Shalehbiron' },
  { sign: 'Virgo', name: 'Tzaphiriron' },
  { sign: 'Libra', name: "A'abiriron" },
  { sign: 'Scorpio', name: 'Necheshthiron' },
  { sign: 'Sagittarius', name: 'Nachashiron' },
  { sign: 'Capricorn', name: 'Dagdagiron' },
  { sign: 'Aquarius', name: 'Bahimiron' },
  { sign: 'Pisces', name: 'Nashimiron' },
];

/** The zodiacal shell's name of `sign`. */
export const signShellName = (sign: Sign): string => SIGN_SHELLS.find((s) => s.sign === sign)!.name;

/** The sign whose zodiacal shell this hive laid on `k`, or null. */
export function signShellAt(hive: Pick<Hive, 'signShells'>, k: CellKey): Sign | null {
  return SIGN_SHELLS.find((s) => hive.signShells[s.sign] === k)?.sign ?? null;
}

/** The signs whose shells this hive laid and has conquered, in zodiac order. Empty in a hive with no zodiacal shells. */
export const fallenSignShells = (hive: Pick<Hive, 'signShells' | 'cells'>): readonly Sign[] =>
  SIGN_SHELLS.filter((s) => {
    const k = hive.signShells[s.sign];
    return k !== undefined && hive.cells[k]?.kind !== 'sealed';
  }).map((s) => s.sign);

/** How many of the planetary shells this hive laid still stand. None in a hive that laid none. */
export const planetaryStanding = (hive: Pick<Hive, 'shells' | 'cells'>): number => SHELLS.filter((s) => standing(hive, s.planet)).length;

/**
 * Whether the Abyss is gated (spec 07, #47): the hive's Supernals sanctum is
 * sealed and a planetary shell it laid still stands. The sanctum then cannot
 * be targeted, so it absorbs no Spirit. A hive that laid no shells (one saved
 * before them) is never gated; zodiacal shells do not gate.
 */
export function abyssGated(hive: Pick<Hive, 'shells' | 'cells' | 'sanctums'>): boolean {
  const site = hive.sanctums.Supernals;
  return site !== undefined && hive.cells[site]?.kind === 'sealed' && planetaryStanding(hive) > 0;
}
