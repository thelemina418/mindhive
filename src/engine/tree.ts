/**
 * The Tree (spec 06, The Tree; Between shells): the ladder drawn as the Tree
 * of Life, where the next shell is marked. Its numbers
 * are pure readouts (`ladderReadout`, `shellReadout`). Pure.
 */
import { bounty, defeatsOf, highestFallen, opens } from './ladder';
import { LAST_NAMED, SHELLS, shellAt, shellById, type ShellId } from './shells';
import { swarmsTo } from './swarm';
import { boundOn } from './vows';
import { fallen } from './front';
import type { GameState } from './state';

/**
 * One shell as the Tree reads it: its id and name, the enemy of bees it is
 * (Propylaia and a numbered shell none), whether it is open, whether
 * the player has met it (`known`: open, or the one after those), its defeats
 * so far, what it would pay (on the shell attempted, its fall under the vows
 * bound now; on any other, or once the shell has fallen, under those taken for the
 * next attempt), whether it is marked, and whether it is the shell attempted now.
 */
export interface ShellReadout {
  readonly shell: ShellId;
  readonly name: string;
  readonly creature: string | null;
  readonly open: boolean;
  readonly known: boolean;
  readonly defeats: number;
  readonly bounty: number;
  readonly marked: boolean;
  readonly here: boolean;
}

/** `shell` as the Tree reads it, from the ladder's defeats, the vows bound and taken, and the mark. */
export function shellReadout(state: GameState, shell: ShellId): ShellReadout {
  const { defeats } = state.ladder;
  const s = shellById(shell);
  const before = defeatsOf(defeats, s.id);
  const here = s.id === state.ladder.shell;
  const vows = here && !fallen(state) ? state.vows : boundOn(s.id, defeats, state.nextVows);
  return { shell: s.id, name: s.name, creature: s.creature, open: opens(defeats, s.id), known: s.place <= highestFallen(defeats) + 2, defeats: before, bounty: bounty(s, defeats, vows), marked: s.id === swarmsTo(state), here };
}

/**
 * The royal jelly the next hive's shell would pay, under the vows taken for
 * it (#589). Where the hive is to swarm by itself to the shell it is on, that
 * is once this one has fallen, so its fall is counted before it.
 */
export function nextBounty(state: GameState): number {
  const to = swarmsTo(state);
  const falls = state.autoSwarm && !fallen(state) && to === state.ladder.shell;
  const defeats = falls ? [...state.ladder.defeats, { shell: to, vows: state.vows, credited: 0 }] : state.ladder.defeats;
  return bounty(shellById(to), defeats, boundOn(to, defeats, state.nextVows));
}

/** The highest numbered shell open (`Shell 11` and up), or null while Thaumiel has not fallen. Every numbered shell below it has fallen. */
export function highestNumberedOpen(state: GameState): number | null {
  const top = highestFallen(state.ladder.defeats) + 1;
  return top > LAST_NAMED ? top : null;
}

/**
 * The Tree's cells: every named shell in ladder order, open or not, then the
 * one cell the numbered shells share, showing the highest open (`Shell 11`,
 * unopened, while none is). The Tree steps that cell down through the
 * numbered shells already defeated with `shellReadout`; `mayMark` allows
 * any open shell.
 */
export function ladderReadout(state: GameState): readonly ShellReadout[] {
  const numbered = shellAt(highestNumberedOpen(state) ?? LAST_NAMED + 1);
  return [...SHELLS, numbered].map((s) => shellReadout(state, s.id));
}
