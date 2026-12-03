/**
 * The standing modifiers (spec 14, Disclosure): what applies to this hive,
 * read in the Royal jelly Inspector. One list of line makers, so a later
 * modifier is one more entry. Pure.
 */
import { fmt, toNumber } from '../engine/num';
import { dignityPlanets, multiplicatio, planetDignity, PLANET_SYMBOL, swarmHardening, TREE_ORDER, type GameState, type Planet } from '../engine/engine';
import { FLOAT_SLACK, multiplierReadout } from './format';

/** One standing modifier: its lines for a state, none where it does not apply yet. */
export type StandingModifier = (state: GameState) => readonly string[];

/** A planet's Dignity this hive, `×1.2 · 3.0h` (DESIGN.md's `name · number · effect`): its factor, and its credited hours to one decimal place, truncated. Pure. */
export function dignityReadout(state: GameState, planet: Planet): string {
  const { hours, factor } = planetDignity(state, planet);
  return `${multiplierReadout(factor)} · ${(Math.floor(hours * 10 + FLOAT_SLACK) / 10).toFixed(1)}h`;
}

const plural = (n: number, one: string): string => `${n} ${one}${n === 1 ? '' : 's'}`;

/** The standing modifiers, in the order the Inspector lists them. */
export const STANDING_MODIFIERS: readonly StandingModifier[] = [
  // Every swarm hardens the qliphoth of the hives after it.
  (s) => [`Qliphoth ${multiplierReadout(toNumber(swarmHardening(s.swarms)))} harder · ${plural(s.swarms, 'swarm')}`],
  // The Queen row's honey and conquest multipliers are the Queen row's own lines (spec 16).
  // Multiplicatio, once disclosed by the first Stone made.
  (s) => {
    const { made, multiplier } = multiplicatio(s);
    return made > 0 ? [`Multiplicatio · every source ×${fmt(multiplier)} · ${plural(made, 'Stone')} made`] : [];
  },
  // Every planet's Dignity (spec 14) on one line (spec 16), in Tree order, once any has some this hive.
  (s) => {
    const dignified = TREE_ORDER.filter((p) => dignityPlanets(s).includes(p));
    return dignified.length > 0 ? [`Dignity · ${dignified.map((p) => `${PLANET_SYMBOL[p]} ${dignityReadout(s, p)}`).join(' · ')} this hive`] : [];
  },
];

/** Every standing modifier's lines for `state`. */
export const standingLines = (state: GameState): string[] => STANDING_MODIFIERS.flatMap((m) => m(state));
