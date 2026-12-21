/**
 * The Tree (spec 06, The Tree; Between shells): the ladder drawn as the Tree
 * of Life, a panel of tending where the next shell is scouted. Its numbers
 * are pure readouts (`ladderReadout`, `shellReadout`). Pure.
 */
import { bounty, defeatsOf, highestFallen, opens } from './ladder';
import { LAST_NAMED, SHELLS, shellAt, shellById, type ShellId } from './shells';
import { swarmsTo } from './swarm';
import { virtueLine, virtueOfShell, virtueReadout } from './virtues';
import type { GameState } from './state';

/**
 * One shell as the Tree reads it: its id and name, the sphere it is averse
 * to (Propylaia and a numbered shell none), whether it is open, its defeats
 * so far, what it would pay under the vows taken for the next attempt,
 * whether it is scouted, whether it is the shell attempted now, and the
 * virtue her first defeat grants as the Tree reads it on her sphere (spec
 * 06, The spheres' virtues), or null where none is built.
 */
export interface ShellReadout {
  readonly shell: ShellId;
  readonly name: string;
  readonly averse: string | null;
  readonly open: boolean;
  readonly defeats: number;
  readonly bounty: number;
  readonly scouted: boolean;
  readonly here: boolean;
  readonly virtue: string | null;
}

/** The virtue line of `shell`'s sphere: its virtue's (`virtueLine`); Propylaia's, Choronzon's, a numbered shell's and Kether's none, said; null for a virtue not built (Constantia, Sapientia). */
function sphereVirtue(state: GameState, shell: ShellId): string | null {
  const id = virtueOfShell(shell);
  if (id !== null) return virtueLine(virtueReadout(state, id));
  const { averse } = shellById(shell);
  if (averse === null) return shell === 'propylaia' ? 'redeems no sphere' : 'no virtue';
  if (averse === 'Kether' || averse === "Da'ath") return `${averse} grants no virtue`;
  return null;
}

/** `shell` as the Tree reads it, from the ladder's defeats, the vows taken for the next attempt and the scout. */
export function shellReadout(state: GameState, shell: ShellId): ShellReadout {
  const { defeats } = state.ladder;
  const s = shellById(shell);
  const before = defeatsOf(defeats, s.id);
  return { shell: s.id, name: s.name, averse: s.averse, open: opens(defeats, s.id), defeats: before, bounty: bounty(s, before, state.nextVows), scouted: s.id === swarmsTo(state), here: s.id === state.ladder.shell, virtue: sphereVirtue(state, s.id) };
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
 * numbered shells already defeated with `shellReadout`; `mayScout` allows
 * any open shell.
 */
export function ladderReadout(state: GameState): readonly ShellReadout[] {
  const numbered = shellAt(highestNumberedOpen(state) ?? LAST_NAMED + 1);
  return [...SHELLS, numbered].map((s) => shellReadout(state, s.id));
}
