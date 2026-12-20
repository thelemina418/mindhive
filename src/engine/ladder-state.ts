/**
 * The ladder's part of the game state (spec 06): the shell attempted and the
 * defeats, the completions and the reliquaries ever taken, the scout, the
 * Queen's powers and the vows. Types and constants only; `state.ts`
 * re-exports them.
 */
import type { ShellId } from './shells';

/** The ladder as the state keeps it (spec 06): the shell attempted now, and one entry per defeat and per completion, kept forever. */
export interface Ladder {
  readonly shell: ShellId;
  /** In the order they happened. A shell's defeat count, and whether it is open, are read from these, with no flags. */
  readonly defeats: readonly Defeat[];
  /** Every completion (spec 06, Between shells: Completion), in the order they happened: a shell's first pays royal jelly, a later one nothing. */
  readonly completions: readonly Defeat[];
  /** Each shell's reliquaries ever taken, by their place in her list (`reliquariesOf`): the first take of each paid royal jelly, every later one a cache of honey. */
  readonly reliquaries: Readonly<Partial<Record<ShellId, readonly number[]>>>;
}

/**
 * The scout (spec 06, Between shells: Scouting): `highest` follows the
 * highest open shell, which a shell's first defeat moves on; a shell's id is
 * one scouted by hand, kept from one attempt to the next; `none`, scouted by
 * hand, stays when a heart falls and plays on to her completion.
 */
export type Scout = 'highest' | 'none' | ShellId;

/** A Queen power (GLOSSARY.md): Fecund, Viaticum, Quickening and Temenos. */
export type QueenPower = 'fecund' | 'viaticum' | 'quickening' | 'temenos';

/** The powers, in the order the Tree's panel lists them. */
export const QUEEN_POWERS: readonly QueenPower[] = ['fecund', 'viaticum', 'quickening', 'temenos'];

/** Each Queen power's level, a whole number from 0. */
export type Queen = Readonly<Record<QueenPower, number>>;

/** A new game's Queen: no power held. */
export const NO_QUEEN: Queen = { fecund: 0, viaticum: 0, quickening: 0, temenos: 0 };

/** A vow (GLOSSARY.md): Adamant, Vigil and Ascesis. */
export type VowId = 'adamant' | 'vigil' | 'ascesis';

/** The vows, in the order the Tree's panel lists them. */
export const VOWS: readonly VowId[] = ['adamant', 'vigil', 'ascesis'];

/** Vows by the level each is taken at (spec 06, Vows in levels): a whole number from 1; a vow not taken is absent. */
export type Vows = Readonly<Partial<Record<VowId, number>>>;

/** No vow taken. */
export const NO_VOWS: Vows = {};

/** One defeat, or one completion: the shell, the vows the attempt was bound to at their levels, and the credited seconds by then. */
export interface Defeat {
  readonly shell: ShellId;
  readonly vows: Vows;
  /** Credited seconds as handed to the `play` call it happened in: focus credits a call's seconds before playing them, so up to that call's length after the step. */
  readonly credited: number;
}
