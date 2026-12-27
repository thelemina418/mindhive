/**
 * A shell's fall in words (spec 10, The shells' words; ADR 0038): taking its
 * heart banishes it. Propylaia is Hekate's gate and no captured sphere, so
 * it is passed, and the gate opens. Pure.
 */
import type { Shell } from './shells';

const isGate = (shell: Pick<Shell, 'id'>): boolean => shell.id === 'propylaia';

type Named = Pick<Shell, 'id' | 'name'>;

/** The Goal while the shell stands: `Banish Lilith`, `Pass the gate`. */
export const toBanish = (shell: Named): string => (isGate(shell) ? 'Pass the gate' : `Banish ${shell.name}`);

/** The return report's line on the fall: `Lilith banished`, `The gate opens`. */
export const fallLine = (shell: Named): string => (isGate(shell) ? 'The gate opens' : `${shell.name} banished`);

/** The shell once its heart is taken: `Lilith is banished`, `The gate is open`. */
export const isBanished = (shell: Named): string => (isGate(shell) ? 'The gate is open' : `${shell.name} is banished`);

/** How often a shell's heart has been taken, `n` times: `banished 2`, `not yet passed`. */
export function timesBanished(shell: Pick<Shell, 'id'>, n: number): string {
  const done = isGate(shell) ? 'passed' : 'banished';
  return n === 0 ? `not yet ${done}` : `${done} ${n}`;
}
