/**
 * The Queen powers (spec 09, What lasts): one a lever, each level multiplying
 * what every bee of that lever does by `queen.gives` (`queenGives`, read by
 * `workings` and the hatching), for good. They are bought with royal jelly in
 * any tending and act at once. A lever's power is on offer once its building
 * has been met. Pure.
 */
import { hasWork } from './buildings';
import { buildingOf } from './levers';
import { gte, sub } from './num';
import type { Planet } from './planets';
import { shellById } from './shells';
import { TUNING } from './tuning';
import { BUILDING_KINDS, type BuildingKind, type GameState, type Queen } from './state';

/** Whether the player has met `kind`: it has work on a shell attempted now, by either hive, or on one beaten before. */
const met = (state: Pick<GameState, 'ladder' | 'second'>, kind: BuildingKind): boolean => [state.ladder.shell, ...(state.second?.hive ? [state.second.hive.shell] : []), ...state.ladder.defeats.map((d) => d.shell)].some((id) => hasWork(shellById(id), kind));

/** The buildings whose lever has a power on offer now, in the panel's order: those met. */
export const offered = (state: Pick<GameState, 'ladder' | 'second'>): readonly BuildingKind[] => BUILDING_KINDS.filter((k) => met(state, k));

/** The royal jelly the next level of `planet`'s power costs: `price × growth^level`, whole jelly. */
export const powerPrice = (queen: Queen, planet: Planet): number => Math.round(TUNING.queen.price * TUNING.queen.growth ** queen[planet]);

/** The royal jelly given for every level held, by the prices they are bought at. */
export const jellyGiven = (queen: Queen): number => (Object.keys(queen) as Planet[]).reduce((sum, planet) => sum + Array.from({ length: queen[planet] }, (_, level) => powerPrice({ ...queen, [planet]: level }, planet)).reduce((a, b) => a + b, 0), 0);

/** Whether the next level of `planet`'s power may be bought now: on offer, and the jelly covers its price. `permits` waits for tending. */
export const mayBuyPower = (state: GameState, planet: Planet): boolean => {
  const kind = buildingOf(planet);
  return kind !== null && met(state, kind) && gte(state.jelly, powerPrice(state.queen, planet));
};

/** With one hollow freed and the Queen given nothing yet, how many powers the royal jelly held would raise, one level each; 0 once any is given, or a second hollow freed. */
export function queenWaits(state: GameState): number {
  if (state.ladder.defeats.length !== 1 || jellyGiven(state.queen) > 0) return 0;
  const each = powerPrice(state.queen, 'Sun');
  return offered(state).filter((_, i) => gte(state.jelly, each * (i + 1))).length;
}

/** `queen` with one more level of `planet`'s power. */
export const withPower = (queen: Queen, planet: Planet): Queen => ({ ...queen, [planet]: queen[planet] + 1 });

/** `state` with the next level of `planet`'s power paid for in jelly and held. */
export function buyPower(state: GameState, planet: Planet): GameState {
  if (!mayBuyPower(state, planet)) return state;
  return { ...state, jelly: sub(state.jelly, powerPrice(state.queen, planet)), queen: withPower(state.queen, planet) };
}
