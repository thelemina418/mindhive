/**
 * The carried plate (spec 07, Disclosure): a save that already held an
 * option when chunk 07 arrived (an imported player, or an older save with
 * enough planet time) is shown once what its planets carry. `carried` is
 * set when the save arrives and never again; a new game never owes it.
 * Pure.
 */
import { grantName, planetReadout, pointsOf, showsPlanets, type Grant } from './options';
import { PLANET_SYMBOL } from './planets';
import { showsOpening } from './opening';
import type { GameState } from './state';

/** Whether the plate is owed, has been seen, or was never owed. */
export type Carried = 'owed' | 'seen' | 'never';

/** What a save arriving with `planetTime` owes: the plate if its time already grants an option, else nothing. */
export const carriedOn = (state: Pick<GameState, 'planetTime'>): Carried => (showsPlanets(state) ? 'owed' : 'never');

/** Whether the plate shows: owed, and after the Opening when both are. */
export const showsCarried = (state: Pick<GameState, 'carried' | 'openingSeen'>): boolean => state.carried === 'owed' && !showsOpening(state);

/** `state` with the plate seen, so it never shows again. */
export const seeCarried = (state: GameState): GameState => ({ ...state, carried: 'seen' });

/** Grants as one line names them: a planet's allowance points summed into one, then each kind by name. */
const grantsNamed = (grants: readonly Grant[]): string[] => {
  const points = grants.reduce((n, g) => n + pointsOf(g), 0);
  return [...(points > 0 ? [grantName({ type: 'allowance', points })] : []), ...grants.filter((g) => g.type !== 'allowance').map(grantName)];
};

/** Each planet holding an option, in Tree order: `☉ Sun · level 8 · allowance +3`. */
export const carriedReadout = (state: Pick<GameState, 'planetTime' | 'habits'>): string[] =>
  planetReadout(state)
    .filter((p) => p.granted.length > 0)
    .map((p) => [`${PLANET_SYMBOL[p.planet]} ${p.planet}`, `level ${p.level}`, ...grantsNamed(p.granted)].join(' · '));
