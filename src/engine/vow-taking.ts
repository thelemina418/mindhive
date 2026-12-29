/**
 * The vow under Plan (spec 09, Made exact: one vow, in rising levels; #623):
 * a choice for the next hive, made at any time, a session's too (#586). It
 * stands until it is set aside: each swarm to a shell already banished is
 * bound at that shell's next level, and one to a shell that never fell is
 * played with none. Pure.
 */
import { vowBounty } from './ladder';
import { shellAt, shellById, type ShellId } from './shells';
import { highestFallen } from './ladder';
import { swarmsTo } from './swarm';
import { VOW_LEVELS, VOW_RULES, vowKept, vowNext, type VowRule } from './vows';
import type { GameState } from './state';

/** The shell the vow would be taken on: the one the hive swarms to next, if banished already; else null. */
export function vowedShell(state: GameState): ShellId | null {
  const to = swarmsTo(state);
  return vowKept(state.ladder.defeats, to) === null ? null : to;
}

/** Whether the vow may be taken now: not taken yet, on a shell with a level left to keep. */
export const mayTakeVow = (state: GameState): boolean => !state.nextVow && vowNext(state.ladder.defeats, swarmsTo(state)) > 0;

/** Whether the vow may be set aside now: taken. The hive playing stays bound to its own until the swarm. */
export const maySetAsideVow = (state: GameState): boolean => state.nextVow;

/** `state` with the vow taken for the next hive. */
export const takeVow = (state: GameState): GameState => (mayTakeVow(state) ? { ...state, nextVow: true } : state);

/** `state` with the vow set aside. */
export const setAsideVow = (state: GameState): GameState => (maySetAsideVow(state) ? { ...state, nextVow: false } : state);

/** A level as Plan writes it: I to VI, and on. */
export const roman = (n: number): string => ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][n] ?? String(n);

/** One level of the vow on the shell marked: its rule, the shell it holds as (null for one not discovered yet), what it pays, and whether it is kept already, the next one, or later. */
export interface VowStep {
  readonly level: number;
  readonly rule: VowRule;
  readonly as: ShellId | null;
  readonly pays: number;
  readonly is: 'kept' | 'next' | 'later';
}

/** The vow as Plan shows it: the shell marked, whether it has been banished, where the vow may be taken; whether it is taken; the level the next hive would be bound at, 0 with none left or none taken there; the level this hive is bound to; whether the shell sends no surges of its own; and every level. */
export interface VowReadout {
  readonly shell: ShellId;
  readonly name: string;
  readonly beaten: boolean;
  readonly taken: boolean;
  readonly next: number;
  readonly bound: number;
  readonly quiet: boolean;
  readonly steps: readonly VowStep[];
}

export function vowReadout(state: GameState): VowReadout {
  const { defeats } = state.ladder;
  const shell = shellById(swarmsTo(state));
  const kept = vowKept(defeats, shell.id);
  const known = highestFallen(defeats) + 2;
  const steps = Array.from({ length: VOW_LEVELS }, (_, i): VowStep => {
    const level = i + 1;
    const as = shellAt(shell.place + level);
    return { level, rule: VOW_RULES[i]!, as: as.place <= known ? as.id : null, pays: vowBounty(shell, level), is: level <= (kept ?? 0) ? 'kept' : level === (kept ?? 0) + 1 ? 'next' : 'later' };
  });
  return { shell: shell.id, name: shell.name, beaten: kept !== null, taken: state.nextVow, next: vowNext(defeats, shell.id), bound: state.vow, quiet: shell.surges === null, steps };
}
