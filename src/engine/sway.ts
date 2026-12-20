/**
 * What the blessings (spec 07, as revised by #425) and the talismans (spec
 * 07, Talismans) do to the rules underneath them, read once from the state
 * for `play` and every readout alike, so readouts equal play: how far the
 * warmth carries and where it is more, the cells a step of her alarm needs,
 * her husks' pace and what they take, her recovery, and where soldiers,
 * nurses and layers work harder. Pure.
 */
import { alarmStep, huskPace, recoveryDivided, warmthKept, type Blessed } from './blessings';
import { talismanFactors } from './talismans';
import type { Glow } from './warmth';
import type { GameState, Talisman } from './state';

/** What the state the sway is read from holds. */
export type Swayed = Blessed & Pick<GameState, 'session' | 'talismans' | 'map'>;

/** The warmth's glow now: its loss ÷ ☉'s factor, and more on the cells ☉'s talismans reach. */
export const glowOf = (state: Swayed, talismans: readonly Talisman[] = state.talismans): Glow => ({ kept: warmthKept(state), at: talismanFactors(state, 'Sun', talismans) });

/** What the blessings and talismans do to the rules underneath them now. */
export interface Sway {
  readonly glow: Glow;
  /** The cells a step of her alarm needs. */
  readonly alarmStep: number;
  /** Her husks' clock against the hive's played seconds. */
  readonly huskPace: number;
  /** What her recovery on a cell is divided by: Apertum's, × ☿'s talismans beside it. */
  readonly slower: (key: string) => number;
  /** What each soldier's strike from a held cell is × : ♂'s talismans there. */
  readonly harder: (key: string) => number;
  /** What a nursery's nurses on a cell hatch × : ♃'s talismans there. */
  readonly nursing: (key: string) => number;
  /** What each worker laying on a cell lays × : ♄'s talismans there. */
  readonly laying: (key: string) => number;
  /** What a husk striking a cell takes is divided by: ☽'s talismans there, during a breather only. */
  readonly takes: (key: string) => number;
}

/** The sway now, with the talismans `talismans` (those placed, unless some went back since). */
export function swayOf(state: Swayed, talismans: readonly Talisman[] = state.talismans): Sway {
  const apertum = recoveryDivided(state);
  const mercury = talismanFactors(state, 'Mercury', talismans);
  const one = (): number => 1;
  return {
    glow: glowOf(state, talismans),
    alarmStep: alarmStep(state),
    huskPace: huskPace(state),
    slower: (key) => apertum * mercury(key),
    harder: talismanFactors(state, 'Mars', talismans),
    nursing: talismanFactors(state, 'Jupiter', talismans),
    laying: talismanFactors(state, 'Saturn', talismans),
    takes: state.session.mode === 'breather' ? talismanFactors(state, 'Moon', talismans) : one,
  };
}
