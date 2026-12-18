/**
 * The carried plate (spec 07, Disclosure; spec 08): a save that already held
 * an option when chunk 07 arrived (an imported player, or an older save with
 * enough planet time) is shown once what its planets carry; a save whose
 * built deeds award achievements when chunk 08 arrived is shown them once.
 * `carried` and `carriedDeeds` are set when the save arrives and never
 * again; a new game owes neither. One plate shows whichever are owed.
 * Pure.
 */
import { deedsReadout } from './achievements';
import { gather, grantName, planetReadout, showsPlanets, type Grant } from './options';
import { PLANET_SYMBOL } from './planets';
import { showsOpening } from './opening';
import type { Deeds, GameState } from './state';

/** Whether the plate is owed, has been seen, or was never owed. */
export type CarriedPlate = 'owed' | 'seen' | 'never';

/** What a save arriving with `planetTime` owes: the plate if its time already grants an option, else nothing. */
export const carriedOn = (state: Pick<GameState, 'planetTime'>): CarriedPlate => (showsPlanets(state) ? 'owed' : 'never');

/** What a save arriving with `deeds` owes: the achievements' lines if its built deeds award any, else nothing. */
export const carriedDeedsOn = (deeds: Deeds | null): CarriedPlate => (awardedLines(deeds).length > 0 ? 'owed' : 'never');

/** Whether the plate shows: either part owed, and after the Opening when both are. */
export const showsCarried = (state: Pick<GameState, 'carried' | 'carriedDeeds' | 'openingSeen'>): boolean =>
  (state.carried === 'owed' || state.carriedDeeds === 'owed') && !showsOpening(state);

/** A part of the plate once dismissed: seen if it was owed, as it was otherwise. */
const seen = (plate: CarriedPlate): CarriedPlate => (plate === 'owed' ? 'seen' : plate);

/** `state` with the plate seen, both its parts, so it never shows again. */
export const seeCarried = (state: GameState): GameState => ({ ...state, carried: seen(state.carried), carriedDeeds: seen(state.carriedDeeds) });

/** The achievements `deeds` alone award, as their lines read: `Examen · breathers ×1.05`. */
const awardedLines = (deeds: Deeds | null): string[] => deedsReadout(deeds).map((a) => `${a.name} · ${a.effect}`);

/** Grants as one line names them: a planet's allowance points summed into one, then each kind by name, then the champions' room. */
const grantsNamed = (grants: readonly Grant[]): string[] => {
  const { allowance, kinds, champions } = gather(grants);
  return [
    ...(allowance > 0 ? [grantName({ type: 'allowance', points: allowance })] : []),
    ...kinds,
    ...(champions > 0 ? [grantName({ type: 'champions', champions })] : []),
  ];
};

/** Each planet holding an option, in Tree order: `☉ Sun · level 8 · allowance +3`. */
export const carriedReadout = (state: Pick<GameState, 'planetTime' | 'habits' | 'ladder' | 'map'>): string[] =>
  planetReadout(state)
    .filter((p) => p.granted.length > 0)
    .map((p) => [`${PLANET_SYMBOL[p.planet]} ${p.planet}`, `level ${p.level}`, ...grantsNamed(p.granted)].join(' · '));

/** The plate's lines: each planet holding an option when `carried` is owed, then each achievement the built deeds award when `carriedDeeds` is. */
export const carriedLines = (state: Pick<GameState, 'planetTime' | 'habits' | 'ladder' | 'map' | 'carried' | 'carriedDeeds' | 'deeds'>): string[] => [
  ...(state.carried === 'owed' ? carriedReadout(state) : []),
  ...(state.carriedDeeds === 'owed' ? awardedLines(state.deeds) : []),
];
