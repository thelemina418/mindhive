/**
 * What the vows are and do (spec 06, Vows in levels; spec 09, What lasts):
 * hardships an attempt on a shell already beaten is bound to, each at a level
 * from I to III. Each level not yet fulfilled on that shell pays her first
 * bounty in full, once (`bounty`, `ladder.ts`). Each is seen on the map:
 * Adamant's ground recovers faster (fewer notches), Vigil's alarm starts
 * higher (more ticks reached), Ascesis starts and hatches a smaller brood.
 * Taking them on the Tree is `vow-taking.ts`'s; `play`, the swarm and the
 * readouts read what each does here. Pure.
 */
import { shellById, type ShellId } from './shells';
import { TUNING } from './tuning';
import { NO_VOWS, VOWS, type Defeat, type GameState, type VowId, type Vows } from './state';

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

/** The levels of `vows` not yet fulfilled on `shell` among `defeats`: what an attempt on her under them pays for. */
export function levelsUnpaid(defeats: readonly Defeat[], shell: ShellId, vows: Vows): number {
  const hers = defeats.filter((d) => d.shell === shell);
  return VOWS.reduce((n, v) => n + Math.max(0, vowLevel(vows, v) - fulfilledIn(hers, v)), 0);
}

/** Whether `vow` is a hardship on `shell`: Vigil is none on one that sends no raids, and is not offered there. */
export const vowActsOn = (shell: ShellId, vow: VowId): boolean => vow !== 'vigil' || shellById(shell).raids !== null;

/** What an attempt on `shell` is bound to of the `vows` taken for the next: none on a shell never beaten, and only those that act on her. */
export const boundOn = (shell: ShellId, defeats: readonly Defeat[], vows: Vows): Vows =>
  defeats.some((d) => d.shell === shell) ? VOWS.filter((v) => !vowActsOn(shell, v)).reduce((kept, v) => withLevel(kept, v, 0), vows) : NO_VOWS;

/** `vows` less those in `bound`: what stays taken once a swarm has bound them. */
export const lessBound = (vows: Vows, bound: Vows): Vows => vowsTaken(bound).reduce((left, v) => withLevel(left, v, 0), vows);

/** What `vows` multiply the shell's recovery by: `vows.recovery` a level of Adamant, compounding. */
export const vowRecovery = (vows: Vows): number => TUNING.vows.recovery ** vowLevel(vows, 'adamant');

/** The steps `vows` start her alarm higher by: `vows.alarm` a level of Vigil (spec 06, Vows in levels). */
export const vowAlarm = (vows: Vows): number => TUNING.vows.alarm * vowLevel(vows, 'vigil');

/** What `vows` multiply the brood by, at the start and in the hatching: `vows.brood` a level of Ascesis, compounding. */
export const vowBrood = (vows: Vows): number => TUNING.vows.brood ** vowLevel(vows, 'ascesis');
