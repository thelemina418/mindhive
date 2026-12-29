/**
 * The shell's classes of ground (spec 09, The two arms; ADR 0035; GLOSSARY.md, Class,
 * Rating): each cell of the shell's turns away a percentage of strike and a
 * percentage of magic, and the pair has a name. Which class a cell is comes
 * with the formation, drawn once; a cell it doesn't name is Plain. From
 * Gamaliel on every shell's heart is Guarded, and a demon's cell has its
 * kind's own class, whatever ground it stands in. Pure.
 */
import { demonsOf } from './demons';
import type { CellClass, DemonKind } from './formation';
import { heartOf } from './map';
import { shellById, type Shell } from './shells';
import { TUNING, type Ratings } from './tuning';

/** The classes, in the order the Grimoire lists them. */
export const CLASSES: readonly CellClass[] = ['plain', 'stone', 'veiled', 'bulwark', 'shrouded', 'guarded'];

/** Whether magic is met on `shell`: from Gamaliel on (spec 09, The shape), where the Shrine may be raised and its heart is Guarded. */
export const hasMagic = (shell: Shell): boolean => shell.place >= shellById('gamaliel').place;

/**
 * Each demon's own class (spec 09, Demons), hard one way: five turn strike,
 * for melissae to open, and five turn magic, for soldiers. Bael keeps
 * soldiers out, Vepar and Amdusias are best reached from two cells off, and
 * a Focalor weakens the ground soldiers would stand on, so each falls to
 * magic; Buer, and the demons that reach for what the hive has, to strike.
 * A Malphas holds more already, so its class is the lighter of the two that
 * turn strike.
 */
export const DEMON_CLASS: Readonly<Record<DemonKind, CellClass>> = {
  malphas: 'veiled',
  bael: 'shrouded',
  vepar: 'shrouded',
  amdusias: 'shrouded',
  focalor: 'shrouded',
  buer: 'bulwark',
  valefor: 'bulwark',
  halphas: 'bulwark',
  raum: 'bulwark',
  vinea: 'bulwark',
};

/** `key`'s class on `shell`: Plain wherever magic is not met; its heart's and a demon's by rule, any other cell's as its formation has it. */
export function classOf(shell: Shell, key: string): CellClass {
  if (hasMagic(shell)) {
    if (key === heartOf(shell)) return 'guarded';
    const demon = demonsOf(shell)[key];
    if (demon !== undefined) return DEMON_CLASS[demon];
  }
  return shell.formation.classes?.[key] ?? 'plain';
}

/** What `key` turns away, in percent. */
export const ratingsOf = (shell: Shell, key: string): Ratings => TUNING.classes[classOf(shell, key)];

/** The share of strike, or of magic, that gets through `key`'s rating, which a Breach has `less` of (`Acting.breached`): 1 for none left. */
export const through = (shell: Shell, key: string, arm: keyof Ratings, less = 0): number => 1 - (ratingsOf(shell, key)[arm] / 100) * (1 - less);
