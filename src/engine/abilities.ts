/**
 * The buildings' offers (spec 09, Pollen and abilities; #486): once a
 * building's raised level reaches `abilities.level` it offers its pair, and
 * the player takes one for this hive, paid in pollen and never swapped. The
 * offer waits until it is taken. Each costs `dearer` times the one the hive
 * took before it, whichever buildings they are. Once a planet's own shell has
 * fallen, that sphere's power lets its building take both (GLOSSARY.md,
 * Virtue), the second once it is raised to `abilities.second`. Offers past
 * the first come with their own ticket (#487). Pure.
 */
import { offeredBy, PAIRS, type AbilityId } from './ability-state';
import { buildingsHere } from './buildings';
import { opens } from './ladder';
import { buildingOf, planetOf } from './levers';
import { gte, sub } from './num';
import type { Planet } from './planets';
import { hasPollen } from './pollen';
import { shellOf, type NamedShellId } from './shells';
import { TUNING } from './tuning';
import type { BuildingKind, GameState } from './state';

/** Each planet's own shell, which lets its building take both. */
export const OWN_SHELL: Readonly<Record<Planet, NamedShellId>> = { Moon: 'gamaliel', Mercury: 'samael', Venus: 'aarab-zaraq', Sun: 'thagirion', Mars: 'golachab', Jupiter: 'ghagsheblah', Saturn: 'satariel' };

/** Whether `planet`'s sphere lets its building take both of its first pair: its own shell has fallen, whenever that was. */
export const takesBoth = (state: Pick<GameState, 'ladder'>, planet: Planet): boolean => state.ladder.defeats.some((d) => d.shell === OWN_SHELL[planet]);

/** A sphere's power over its building, as the Tree lists it: whose, on which building, by which shell, and whether it is held. */
export interface SphereReadout {
  readonly planet: Planet;
  readonly building: BuildingKind;
  readonly shell: NamedShellId;
  readonly held: boolean;
}

/** The planets in the order the ladder meets their own shells. */
const SPHERES = Object.keys(OWN_SHELL) as readonly Planet[];

/** The planets' sphere powers, in the ladder's order; none before pollen is met, since none does anything without it. */
export const sphereReadout = (state: GameState): readonly SphereReadout[] =>
  !hasPollen(shellOf(state)) && !opens(state, 'samael')
    ? []
    : SPHERES.map((planet) => ({ planet, building: buildingOf(planet), shell: OWN_SHELL[planet], held: takesBoth(state, planet) }));

/** A building's pair as its row shows it: the raised level the next of it is offered at and whether that is reached, what one costs now, whether both may be had in the end, whether one may be taken now (`open`), whether all it may have is taken (`full`), and each with whether it is taken. */
export interface OfferReadout {
  readonly kind: BuildingKind;
  readonly level: number;
  readonly price: number;
  readonly reached: boolean;
  readonly both: boolean;
  readonly open: boolean;
  readonly full: boolean;
  readonly pair: readonly { readonly ability: AbilityId; readonly taken: boolean }[];
}

/** The pollen the hive's `nth` ability costs, from 0. */
export const abilityPrice = (nth: number): number => TUNING.abilities.price * TUNING.abilities.dearer ** nth;

/** `kind`'s pair now; null on a shell with no pollen to buy it with, and where the building has no work. */
export function offerOf(state: GameState, kind: BuildingKind): OfferReadout | null {
  if (!hasPollen(shellOf(state)) || !buildingsHere(state).includes(kind)) return null;
  const pair = PAIRS[kind].map((ability) => ({ ability, taken: state.abilities.includes(ability) }));
  const both = takesBoth(state, planetOf(kind));
  const had = pair.filter((p) => p.taken).length;
  const level = both && had > 0 ? TUNING.abilities.second : TUNING.abilities.level;
  const reached = state.buildings[kind].level >= level;
  const full = had >= (both ? 2 : 1);
  return { kind, level, price: abilityPrice(state.abilities.length), reached, both, open: reached && !full, full, pair };
}

/** Whether `ability` may be taken: its building offers it, it isn't had, and the pollen covers it. */
export function mayTakeAbility(state: GameState, ability: AbilityId): boolean {
  const offer = offerOf(state, offeredBy(ability));
  return offer !== null && offer.open && !state.abilities.includes(ability) && gte(state.pollen, offer.price);
}

/** `state` with `ability` taken, its pollen paid: it acts from the next second the hive plays. */
export const takeAbility = (state: GameState, ability: AbilityId): GameState => ({ ...state, pollen: sub(state.pollen, abilityPrice(state.abilities.length)), abilities: [...state.abilities, ability] });
