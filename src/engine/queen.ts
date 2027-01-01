/**
 * The Queen powers (spec 09, What lasts): one a lever, each level multiplying
 * what every bee of that lever does by `queen.gives` (`queenGives`, read by
 * `workings` and the hatching), for good. They are bought with royal jelly in
 * any tending and act at once. A lever's power is on offer once its building
 * has been met. One more, `stores`, is no lever's: each level multiplies the
 * honey every later hive begins with (`startingHoney`). Pure.
 */
import { hasWork } from './buildings';
import { buildingOf } from './levers';
import { gte, sub } from './num';
import type { Power } from './ladder-state';
import { shellById, type ShellId } from './shells';
import { TUNING } from './tuning';
import { attemptHoney, BUILDING_KINDS, type BuildingKind, type GameState, type Queen } from './state';

/** Whether the player has met `kind`: it has work on a shell attempted now, by either hive, or on one beaten before. */
const met = (state: Pick<GameState, 'ladder' | 'second'>, kind: BuildingKind): boolean => [state.ladder.shell, ...(state.second?.hive ? [state.second.hive.shell] : []), ...state.ladder.defeats.map((d) => d.shell)].some((id) => hasWork(shellById(id), kind));

/** The buildings whose lever has a power on offer now, in the panel's order: those met. */
export const offered = (state: Pick<GameState, 'ladder' | 'second'>): readonly BuildingKind[] => BUILDING_KINDS.filter((k) => met(state, k));

/** The royal jelly the next level of `power` costs: `price × growth^level`, whole jelly. */
export const powerPrice = (queen: Queen, power: Power): number => Math.round(TUNING.queen.price * TUNING.queen.growth ** queen[power]);

/** The royal jelly given for every level held, by the prices they are bought at. */
export const jellyGiven = (queen: Queen): number => (Object.keys(queen) as Power[]).reduce((sum, power) => sum + Array.from({ length: queen[power] }, (_, level) => powerPrice({ ...queen, [power]: level }, power)).reduce((a, b) => a + b, 0), 0);

/** Whether the next level of `power` may be bought now: on offer, and the jelly covers its price. `permits` waits for tending. */
export const mayBuyPower = (state: GameState, power: Power): boolean => (power === 'stores' || met(state, buildingOf(power))) && gte(state.jelly, powerPrice(state.queen, power));

/** What the levels of `stores` held multiply a new hive's honey by. */
export const storesGive = (queen: Queen): number => TUNING.queen.stores ** queen.stores;

/** The honey a hive that swarms to `shell` begins with: the shell's own (`attemptHoney`), × what `stores` gives. */
export const startingHoney = (queen: Queen, shell: ShellId): number => attemptHoney(shell) * storesGive(queen);

/** With one hollow freed and the Queen given nothing yet, how many powers the royal jelly held would raise, one level each; 0 once any is given, or a second hollow freed. */
export function queenWaits(state: GameState): number {
  if (state.ladder.defeats.length !== 1 || jellyGiven(state.queen) > 0) return 0;
  const each = powerPrice(state.queen, 'Sun');
  return offered(state).filter((_, i) => gte(state.jelly, each * (i + 1))).length;
}

/** `queen` with one more level of `power`. */
export const withPower = (queen: Queen, power: Power): Queen => ({ ...queen, [power]: queen[power] + 1 });

/** `state` with the next level of `power` paid for in jelly and held. */
export function buyPower(state: GameState, power: Power): GameState {
  if (!mayBuyPower(state, power)) return state;
  return { ...state, jelly: sub(state.jelly, powerPrice(state.queen, power)), queen: withPower(state.queen, power) };
}
