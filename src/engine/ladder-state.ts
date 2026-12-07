/**
 * The ladder's part of the game state (spec 06): the shell attempted and the
 * defeats, the bivouac, the Queen's powers and the vows. Types and constants
 * only; `state.ts` re-exports them.
 */
import type { ShellId } from './shells';
import type { GameState } from './state';

/** The ladder as the state keeps it (spec 06): the shell attempted now, and one entry per defeat, kept forever. */
export interface Ladder {
  readonly shell: ShellId;
  /** In the order they happened. A shell's defeat count, and whether it is open, are read from these, with no flags. */
  readonly defeats: readonly Defeat[];
}

/** The bivouac's choice in progress: the shell chosen (always `ladder.shell`) and the vows taken for the next attempt. */
export interface Bivouac {
  readonly shell: ShellId;
  readonly vows: readonly VowId[];
}

/** Whether `state` is in the bivouac. */
export const inBivouac = (state: GameState): state is GameState & { readonly bivouac: Bivouac } => state.bivouac !== null;

/** A Queen power (GLOSSARY.md): Fecund, Viaticum, Quickening and Temenos. */
export type QueenPower = 'fecund' | 'viaticum' | 'quickening' | 'temenos';

/** The powers, in the order the bivouac's panel lists them. */
export const QUEEN_POWERS: readonly QueenPower[] = ['fecund', 'viaticum', 'quickening', 'temenos'];

/** Each Queen power's level, a whole number from 0. */
export type Queen = Readonly<Record<QueenPower, number>>;

/** A new game's Queen: no power held. */
export const NO_QUEEN: Queen = { fecund: 0, viaticum: 0, quickening: 0, temenos: 0 };

/** A vow (GLOSSARY.md): Adamant, Unwalled and Ascesis. */
export type VowId = 'adamant' | 'unwalled' | 'ascesis';

/** The vows, in the order the bivouac's panel lists them. */
export const VOWS: readonly VowId[] = ['adamant', 'unwalled', 'ascesis'];

/** One defeat: the shell whose heart was taken, the vows the attempt was bound to, and the credited seconds by then. */
export interface Defeat {
  readonly shell: ShellId;
  readonly vows: readonly VowId[];
  /** Credited seconds as handed to the `play` call the heart fell in: focus credits a call's seconds before playing them, so up to that call's length after the fall's step. */
  readonly credited: number;
}
