/**
 * What the vow is (spec 09, Made exact: one vow, in rising levels; #623): a
 * hardship taken on a shell already banished, at the level after the highest
 * the shell has fallen under, from I to VI. Each level keeps the rules of
 * those below it, adds one of its own, and has the shell hold as the one that
 * many places up the ladder does (`underVow` in `shells.ts`). Each pays once
 * a shell, by itself (`vowBounty` in `ladder.ts`). None takes anything the
 * player has. Taking it is `vow-taking.ts`'s. Pure.
 */
import type { ShellId } from './shells';
import { TUNING } from './tuning';
import type { Defeat, GameState } from './state';

/** The vow's rules, the first level's first: more demons, unrest that starts higher, ground that recovers faster, more demons again with every sleeper awake, ground taken bare of wax, and demons that come back. */
export const VOW_RULES = ['demons', 'unrest', 'recovery', 'awake', 'bare', 'returns'] as const;
export type VowRule = (typeof VOW_RULES)[number];

/** The highest level: a rule each. */
export const VOW_LEVELS: number = VOW_RULES.length;

/** Whether a vow at `level` has `rule`. */
export const vowHas = (level: number, rule: VowRule): boolean => level > VOW_RULES.indexOf(rule);

/** The demons a vow at `level` stands past the shell's own: `vows.demons` for each of the two rules that bring more. */
export const vowDemons = (level: number): number => TUNING.vows.demons * (['demons', 'awake'] as const).filter((r) => vowHas(level, r)).length;

/** The steps a vow at `level` starts the shell's unrest higher by. */
export const vowUnrest = (level: number): number => (vowHas(level, 'unrest') ? TUNING.vows.unrest : 0);

/** What a vow at `level` multiplies the shell's recovery by. */
export const vowRecovery = (level: number): number => (vowHas(level, 'recovery') ? TUNING.vows.recovery : 1);

/** Whether Plan shows the vow: any shell banished, since it is taken on one. */
export const showsVows = (state: Pick<GameState, 'ladder'>): boolean => state.ladder.defeats.length > 0;

/** The highest level of the vow `shell` has fallen under among `defeats`: 0 with none, null where it has never fallen. */
export function vowKept(defeats: readonly Defeat[], shell: ShellId): number | null {
  const fell = defeats.filter((d) => d.shell === shell);
  return fell.length === 0 ? null : Math.max(...fell.map((d) => d.vow));
}

/** The level the vow would be at on `shell` now: one past the highest it has fallen under; 0 where it has never fallen, and once every level has been kept. */
export function vowNext(defeats: readonly Defeat[], shell: ShellId): number {
  const kept = vowKept(defeats, shell);
  return kept === null || kept >= VOW_LEVELS ? 0 : kept + 1;
}
