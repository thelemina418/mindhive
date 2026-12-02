/**
 * The standing modifiers (spec 14, Disclosure): what applies to this hive,
 * read in the Royal jelly Inspector. One list of line makers, so a later
 * modifier is one more entry. Pure.
 */
import { fmt, toNumber } from '../engine/num';
import { dignityPlanets, multiplicatio, planetDignity, PLANET_SYMBOL, queenConquest, queenMultiplier, swarmHardening, TREE_ORDER, type GameState, type Planet } from '../engine/engine';
import { FLOAT_SLACK, multiplierReadout } from './format';

/** One standing modifier: its lines for a state, none where it does not apply yet. */
export type StandingModifier = (state: GameState) => readonly string[];

/**
 * A planet's Dignity this hive, `×1.2 · 3.0h this hive`: its factor, and its
 * credited hours to one decimal place, truncated. Pure.
 */
export function dignityReadout(state: GameState, planet: Planet): string {
  const { hours, factor } = planetDignity(state, planet);
  return `${multiplierReadout(factor)} · ${(Math.floor(hours * 10 + FLOAT_SLACK) / 10).toFixed(1)}h this hive`;
}

const plural = (n: number, one: string): string => `${n} ${one}${n === 1 ? '' : 's'}`;

/** The standing modifiers, in the order the Inspector lists them. */
export const STANDING_MODIFIERS: readonly StandingModifier[] = [
  // Every swarm hardens the qliphoth of the hives after it.
  (s) => [`Qliphoth ${multiplierReadout(toNumber(swarmHardening(s.swarms)))} harder · ${plural(s.swarms, 'swarm')}`],
  (s) => [`Honey at the Heart ${multiplierReadout(queenMultiplier(s.queen))} · Queen row`],
  (s) => [`Diverted qi ${multiplierReadout(queenConquest(s.queen))} against resistance · Queen row`],
  // Multiplicatio, once disclosed by the first Stone made.
  (s) => {
    const { made, multiplier } = multiplicatio(s);
    return made > 0 ? [`Multiplicatio · every source ×${fmt(multiplier)} · ${plural(made, 'Stone')} made`] : [];
  },
  // Each planet's Dignity (spec 14), in Tree order, once it has any this hive.
  (s) => {
    const dignified = dignityPlanets(s);
    return TREE_ORDER.filter((p) => dignified.includes(p)).map((p) => `${PLANET_SYMBOL[p]} Dignity ${dignityReadout(s, p)}`);
  },
];

/** Every standing modifier's lines for `state`. */
export const standingLines = (state: GameState): string[] => STANDING_MODIFIERS.flatMap((m) => m(state));
