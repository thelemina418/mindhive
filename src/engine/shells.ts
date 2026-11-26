/**
 * The averse shells (spec 07, #35): six named greater qliphoth on ring 4's
 * corners of every Citrinitas hive, each the averse of a planet but ♄. In
 * every rule but their names and resistance they are ordinary qliphoth: their
 * fall grants nothing. ♄'s averse, Satariel, is its sanctum.
 */
import type { CellKey, Hive, Planet } from './hive';

/** A planet with an averse shell: every planet but ♄, whose averse is its sanctum. */
export type ShellPlanet = Exclude<Planet, 'Saturn'>;

/** The averse shells in the order of the spheres outward, the order their resistance rises in and the Goal line names them. */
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
