/**
 * What the vows are and do (spec 06, Vows in levels; spec 09, What lasts):
 * hardships an attempt on a shell already beaten is bound to, each at a level
 * from I to III. Each level not yet fulfilled on that shell pays a share of its
 * first bounty, once, most of it at III (`bounty`, `ladder.ts`). Each gives up part of
 * what the Queen powers give (`boundQueen`; #608), and each is seen on the map:
 * Adamant's ground recovers faster (fewer notches), Vigil's unrest starts
 * higher (more ticks reached), Ascesis starts and hatches a smaller brood.
 * Taking them on the Tree is `vow-taking.ts`'s; `play`, the swarm and the
 * readouts read what each does here. Pure.
 */
import type { Planet } from './planets';
import { shellById, type ShellId } from './shells';
import { TUNING } from './tuning';
import { NO_VOWS, VOWS, type Defeat, type GameState, type Queen, type VowId, type Vows } from './state';

/** Whether `vow` is one of the vows. */
export const isVowId = (vow: unknown): vow is VowId => (VOWS as readonly unknown[]).includes(vow);

/** The level `vow` is taken at in `vows`: 0 when not taken. */
export const vowLevel = (vows: Vows, vow: VowId): number => vows[vow] ?? 0;

/** The vows taken in `vows`, in `VOWS`' order. */
export const vowsTaken = (vows: Vows): VowId[] => VOWS.filter((v) => vowLevel(vows, v) > 0);

/** `vows` with `vow` at `level`, absent at 0, in `VOWS`' order. */
export const withLevel = (vows: Vows, vow: VowId, level: number): Vows =>
  Object.fromEntries(VOWS.map((v): [VowId, number] => [v, v === vow ? level : vowLevel(vows, v)]).filter(([, n]) => n > 0));

/** Whether the Tree shows the vows: any shell beaten, since a vow is taken on one. */
export const showsVows = (state: Pick<GameState, 'ladder'>): boolean => state.ladder.defeats.length > 0;

/** The highest level of `vow` fulfilled among `defeats`: a shell beaten under it at that level; 0 if none. */
export const fulfilledIn = (defeats: readonly Defeat[], vow: VowId): number => defeats.reduce((n, d) => Math.max(n, vowLevel(d.vows, vow)), 0);

/** What `vow` at `level` pays on `shell`, in its first bounties: `vows.pays` for each level not yet fulfilled on it among `defeats`. */
export function vowPays(defeats: readonly Defeat[], shell: ShellId, vow: VowId, level: number): number {
  const paid = fulfilledIn(defeats.filter((d) => d.shell === shell), vow);
  return TUNING.vows.pays.slice(paid, Math.max(paid, level)).reduce((n, share) => n + share, 0);
}

/** The Queen powers each vow binds, by planet: Adamant the strike and the magic, Vigil the wax, Ascesis the hatching. */
export const BINDS: Readonly<Record<VowId, readonly Planet[]>> = { adamant: ['Mars', 'Moon'], vigil: ['Saturn'], ascesis: ['Venus'] };

/** The levels of the Queen powers a hive bound to `vows` has of those held in `queen`: `vows.queen` of a power's levels given up for each level of the vow that binds it. They need not be whole. */
export function boundQueen(queen: Queen, vows: Vows): Queen {
  const bound = { ...queen };
  for (const vow of vowsTaken(vows)) for (const planet of BINDS[vow]) bound[planet] = queen[planet] * Math.max(0, 1 - TUNING.vows.queen * vowLevel(vows, vow));
  return bound;
}

/** Whether `vow` is a hardship on `shell`: Vigil is none on one that sends no surges, and is not offered there. */
export const vowActsOn = (shell: ShellId, vow: VowId): boolean => vow !== 'vigil' || shellById(shell).surges !== null;

/** What an attempt on `shell` is bound to of the `vows` taken for the next: none on a shell never beaten, and only those that act on it. */
export const boundOn = (shell: ShellId, defeats: readonly Defeat[], vows: Vows): Vows =>
  defeats.some((d) => d.shell === shell) ? VOWS.filter((v) => !vowActsOn(shell, v)).reduce((kept, v) => withLevel(kept, v, 0), vows) : NO_VOWS;

/** `vows` less those in `bound`: what stays taken once a swarm has bound them. */
export const lessBound = (vows: Vows, bound: Vows): Vows => vowsTaken(bound).reduce((left, v) => withLevel(left, v, 0), vows);

/** What `vows` multiply the shell's recovery by: `vows.recovery` a level of Adamant, compounding. */
export const vowRecovery = (vows: Vows): number => TUNING.vows.recovery ** vowLevel(vows, 'adamant');

/** The steps `vows` start the shell's unrest higher by: `vows.unrest` a level of Vigil (spec 06, Vows in levels). */
export const vowUnrest = (vows: Vows): number => TUNING.vows.unrest * vowLevel(vows, 'vigil');

/** What `vows` multiply the brood by, at the start and in the hatching: `vows.brood` a level of Ascesis, compounding. */
export const vowBrood = (vows: Vows): number => TUNING.vows.brood ** vowLevel(vows, 'ascesis');
