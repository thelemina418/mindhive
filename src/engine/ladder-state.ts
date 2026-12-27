/**
 * The ladder's part of the game state (spec 06): the shell attempted and the
 * defeats, the completions and the reliquaries ever taken, the mark, the
 * Queen's powers and the vows. Types and constants only; `state.ts`
 * re-exports them.
 */
import type { Planet } from './planets';
import type { ShellId } from './shells';
import type { HeroId } from './hero-state';

/** The ladder as the state keeps it (spec 06): the shell attempted now, and one entry per defeat and per completion, kept forever. */
export interface Ladder {
  readonly shell: ShellId;
  /** In the order they happened. A shell's defeat count, and whether it is open, are read from these, with no flags. */
  readonly defeats: readonly Defeat[];
  /** Every completion (spec 06, Between shells: Completion), in the order they happened: a shell's first pays royal jelly, a later one nothing. */
  readonly completions: readonly Defeat[];
  /** Each shell's reliquaries ever taken, by their place in its list (`reliquariesOf`): the first take of each paid royal jelly, every later one a cache of honey. */
  readonly reliquaries: Readonly<Partial<Record<ShellId, readonly number[]>>>;
}

/**
 * The mark (spec 06, Between shells: Marking): `highest` follows the
 * highest open shell, which a shell's first defeat moves on; a shell's id is
 * one marked by hand, kept from one attempt to the next; `none`, marked by
 * hand, stays when a heart falls and plays on to the shell's completion.
 */
export type Mark = 'highest' | 'none' | ShellId;

/** Each Queen power's level (GLOSSARY.md, Queen power; spec 09, What lasts), a whole number from 0: one a lever, by its planet. */
export type Queen = Readonly<Record<Planet, number>>;

/** A new game's Queen: no power held. */
export const NO_QUEEN: Queen = { Sun: 0, Venus: 0, Mercury: 0, Moon: 0, Mars: 0, Jupiter: 0, Saturn: 0 };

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
  /** The Hero who led the hive, whose renown it is (`hero-trees.ts`); absent with none, and `every` for a defeat from before renown (save version 52). */
  readonly hero?: HeroId | 'every';
}
