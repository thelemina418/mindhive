/**
 * The standing modifiers (spec 14, Disclosure): what applies to this hive,
 * read in the Royal jelly Inspector. One list of line makers, so a later
 * modifier (Dignity, #118) is one more entry. Pure.
 */
import { fmt } from '../engine/num';
import { multiplicatio, queenConquest, queenMultiplier, swarmHardening, type GameState } from '../engine/engine';
import { multiplierReadout } from './format';

/** One standing modifier: its lines for a state, none where it does not apply yet. */
export type StandingModifier = (state: GameState) => readonly string[];

const plural = (n: number, one: string): string => `${n} ${one}${n === 1 ? '' : 's'}`;

/** The standing modifiers, in the order the Inspector lists them. */
export const STANDING_MODIFIERS: readonly StandingModifier[] = [
  // Every swarm hardens the qliphoth of the hives after it.
  (s) => [`Qliphoth ${multiplierReadout(swarmHardening(s.swarms))} harder · ${plural(s.swarms, 'swarm')}`],
  (s) => [`Honey at the Heart ${multiplierReadout(queenMultiplier(s.queen))} · Queen row`],
  (s) => [`Diverted qi ${multiplierReadout(queenConquest(s.queen))} against resistance · Queen row`],
  // Multiplicatio, once disclosed by the first Stone made.
  (s) => {
    const { made, multiplier } = multiplicatio(s);
    return made > 0 ? [`Multiplicatio · every source ×${fmt(multiplier)} · ${plural(made, 'Stone')} made`] : [];
  },
];

/** Every standing modifier's lines for `state`. */
export const standingLines = (state: GameState): string[] => STANDING_MODIFIERS.flatMap((m) => m(state));
