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
import { cellsOf, rulesOf, type Rules } from './talisman-rules';
import { shellOf } from './shells';
import { silenceAt, virtuesOf, type Virtues } from './virtues';
import { regnumReach } from './regnum';
import type { AlarmSway } from './husks';
import type { Glow } from './warmth';
import type { GameState, Talisman } from './state';

/** What the state the sway is read from holds: Somnium's pick, the history and the habits (Claritas's hours) where it has them. */
export type Swayed = Blessed & Pick<GameState, 'session' | 'talismans' | 'map' | 'ladder'> & Partial<Pick<GameState, 'somnium' | 'history' | 'habits' | 'regnum'>>;

/** The warmth's glow now: its loss ÷ ☉'s factor, more on the cells ☉'s 1-point talismans reach, a source at each 2-point one, a lossless way to each 3-point one, and none lost across Claritas's cells. */
export const glowOf = (state: Swayed, talismans: readonly Talisman[] = state.talismans, virtues: Virtues = virtuesOf(state)): Glow => ({
  kept: warmthKept(state),
  at: talismanFactors(state, 'Sun', talismans),
  sources: cellsOf(talismans, 'Sun', 2),
  ways: cellsOf(talismans, 'Sun', 3),
  clear: virtues.claritas,
});

/** What the blessings and talismans do to the rules underneath them now. */
export interface Sway {
  /** The virtues' ranks (spec 06, The spheres' virtues), read once. */
  readonly virtues: Virtues;
  readonly glow: Glow;
  /** The cells a step of her alarm needs. */
  readonly alarmStep: number;
  /** What her alarm answers to: ☿'s blessing and 2-point talismans, Silentium and Regnum's cells. */
  readonly alarm: AlarmSway;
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
  /** Where the 2-point and 3-point talismans' rules hold (#428, #433), and the soldiers Fortitudo adds across every edge (`edge`). */
  readonly rules: Rules;
}

/** The sway now, with the talismans `talismans` (those placed, unless some went back since). */
export function swayOf(state: Swayed, talismans: readonly Talisman[] = state.talismans): Sway {
  const apertum = recoveryDivided(state);
  const mercury = talismanFactors(state, 'Mercury', talismans);
  const one = (): number => 1;
  const virtues = virtuesOf(state);
  const shell = shellOf(state);
  const rules = rulesOf(shell, talismans, state.session.mode === 'breather');
  const step = alarmStep(state);
  return {
    virtues,
    glow: glowOf(state, talismans, virtues),
    alarmStep: step,
    alarm: { step, quiet: rules.quiet, lower: silenceAt(virtues.silentium), began: regnumReach(shell, state.regnum ?? []) },
    huskPace: huskPace(state),
    slower: (key) => apertum * mercury(key),
    harder: talismanFactors(state, 'Mars', talismans),
    nursing: talismanFactors(state, 'Jupiter', talismans),
    laying: talismanFactors(state, 'Saturn', talismans),
    takes: state.session.mode === 'breather' ? talismanFactors(state, 'Moon', talismans) : one,
    rules: virtues.fortitudo > 0 ? { ...rules, edge: virtues.fortitudo } : rules,
  };
}
