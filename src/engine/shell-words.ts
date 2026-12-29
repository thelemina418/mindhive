/**
 * A shell's fall in words (spec 10, The shells' words; ADR 0038): taking its
 * heart banishes it. The Gate is Hekate's and no captured sphere, so
 * it is passed, and the Gate opens. Pure.
 */
import type { Shell } from './shells';

const isGate = (shell: Pick<Shell, 'id'>): boolean => shell.id === 'propylaia';

type Named = Pick<Shell, 'id' | 'name'>;

/** The shell's name within a sentence: `Swarm to the Gate`, `in Galleria`. */
export const within = (shell: Named): string => (isGate(shell) ? 'the Gate' : shell.name);

/** The shell begun again: `a fresh Gate`, `a fresh Galleria`. */
export const afresh = (shell: Named): string => `a fresh ${isGate(shell) ? 'Gate' : shell.name}`;

/** The Goal while the shell stands: `Banish Galleria`, `Pass the Gate`. */
export const toBanish = (shell: Named): string => (isGate(shell) ? 'Pass the Gate' : `Banish ${shell.name}`);

/** The return report's line on the fall: `Galleria banished`, `The Gate opens`. */
export const fallLine = (shell: Named): string => (isGate(shell) ? 'The Gate opens' : `${shell.name} banished`);

/** The shell once its heart is taken: `Galleria is banished`, `The Gate is open`. */
export const isBanished = (shell: Named): string => (isGate(shell) ? 'The Gate is open' : `${shell.name} is banished`);

/** How often a shell's heart has been taken, `n` times: `banished 2`, `not yet passed`. */
export function timesBanished(shell: Pick<Shell, 'id'>, n: number): string {
  const done = isGate(shell) ? 'passed' : 'banished';
  return n === 0 ? `not yet ${done}` : `${done} ${n}`;
}
