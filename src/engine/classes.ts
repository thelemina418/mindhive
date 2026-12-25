/**
 * Her classes of ground (spec 09, The two arms; ADR 0035; GLOSSARY.md, Class,
 * Rating): each cell of hers turns away a percentage of strike and a
 * percentage of magic, and the pair has a name. Which class a cell is comes
 * with the formation, drawn once; a cell it doesn't name is Plain, and from
 * Gamaliel on every shell's heart is Guarded. Pure.
 */
import type { CellClass } from './formation';
import { heartOf } from './map';
import { shellById, type Shell } from './shells';
import { TUNING, type Ratings } from './tuning';

/** The classes, in the order the Grimoire lists them. */
export const CLASSES: readonly CellClass[] = ['plain', 'stone', 'veiled', 'bulwark', 'shrouded', 'guarded'];

/** Whether magic is met on `shell`: from Gamaliel on (spec 09, The shape), where the Shrine may be raised and her heart is Guarded. */
export const hasMagic = (shell: Shell): boolean => shell.place >= shellById('gamaliel').place;

/** `key`'s class on `shell`: her heart's by rule, any other cell's as her formation has it. */
export const classOf = (shell: Shell, key: string): CellClass => (key === heartOf(shell) && hasMagic(shell) ? 'guarded' : (shell.formation.classes?.[key] ?? 'plain'));

/** What `key` turns away, in percent. */
export const ratingsOf = (shell: Shell, key: string): Ratings => TUNING.classes[classOf(shell, key)];

/** The share of strike, or of magic, that gets through `key`'s rating. */
export const through = (shell: Shell, key: string, arm: keyof Ratings): number => 1 - ratingsOf(shell, key)[arm] / 100;
