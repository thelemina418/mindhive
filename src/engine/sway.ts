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
import { pathsOf, type Paths } from './paths';
import { breatherGround, claritasReach, takenThisSession } from './path-rules';
import type { AlarmSway } from './husks';
import { chilledBy } from './demon-rules';
import type { Glow } from './warmth';
import type { GameState, Talisman } from './state';

/** What the state the sway is read from holds: Somnium's pick, the history and the habits (Claritas's hours) where it has them. */
export type Swayed = Blessed & Pick<GameState, 'session' | 'talismans' | 'map' | 'ladder'> & Partial<Pick<GameState, 'somnium' | 'history' | 'habits' | 'regnum' | 'hive'>>;

/** The warmth's glow now: its loss ÷ ☉'s factor, more on the cells ☉'s 1-point talismans reach, a source at each 2-point one, a lossless way to each 3-point one, none lost across Claritas's reach (across every held cell in a breather under Samekh), the cells taken this session as warm as the Heart under Lamed, and the cells a Focalor chills. */
export const glowOf = (state: Swayed, talismans: readonly Talisman[] = state.talismans, virtues: Virtues = virtuesOf(state), paths: Paths = pathsOf(state)): Glow => ({
  kept: warmthKept(state),
  at: talismanFactors(state, 'Sun', talismans),
  sources: cellsOf(talismans, 'Sun', 2),
  ways: cellsOf(talismans, 'Sun', 3),
  clear: paths.has('samekh') && state.session.mode === 'breather' ? Infinity : claritasReach(virtues, paths),
  hot: takenThisSession(paths, state.session, state.map.cells, state.hive?.changes ?? []),
  chill: chilledBy(shellOf(state), state.map.cells),
});

/** What the blessings and talismans do to the rules underneath them now. */
export interface Sway {
  /** The virtues' ranks (spec 06, The spheres' virtues), read once. */
  readonly virtues: Virtues;
  /** The paths open (spec 06, The paths' virtues), read once. */
  readonly paths: Paths;
  /** Claritas's reach (`claritasReach`): Nun's and Yod's cells are within it of the Heart. */
  readonly reach: number;
  /** The comb levels more every comb gives honey at: 1 in a breather under Tzaddi, else 0. */
  readonly richer: number;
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
  const paths = pathsOf(state);
  const shell = shellOf(state);
  const breather = state.session.mode === 'breather';
  const rules = rulesOf(shell, talismans, breather);
  const step = alarmStep(state);
  const regnum = state.regnum ?? [];
  const lower = silenceAt(virtues.silentium) + (paths.has('shin') ? regnum.length : 0);
  return {
    virtues,
    paths,
    reach: claritasReach(virtues, paths),
    richer: breather && paths.has('tzaddi') ? 1 : 0,
    glow: glowOf(state, talismans, virtues, paths),
    alarmStep: step,
    alarm: {
      step,
      quiet: rules.quiet,
      lower,
      began: regnumReach(shell, regnum),
      deposits: paths.has('peh'),
      fallen: paths.has('mem'),
      before: breatherGround(paths, state.session, state.map.cells, state.hive?.changes ?? []),
    },
    huskPace: huskPace(state),
    slower: (key) => apertum * mercury(key),
    harder: talismanFactors(state, 'Mars', talismans),
    nursing: talismanFactors(state, 'Jupiter', talismans),
    laying: talismanFactors(state, 'Saturn', talismans),
    takes: state.session.mode === 'breather' ? talismanFactors(state, 'Moon', talismans) : one,
    rules: virtues.fortitudo > 0 ? { ...rules, edge: virtues.fortitudo } : rules,
  };
}
