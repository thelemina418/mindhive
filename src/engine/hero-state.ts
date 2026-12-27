/**
 * A hive's Hero in the game state (spec 09, Heroes; ADR 0039): who leads it,
 * the Hero abilities in its slots, each in one of its forms, and what each
 * use has left. Types and constants only; `state.ts` re-exports them.
 */

/** The Heroes (GLOSSARY.md, Hero). */
export const HERO_IDS = ['warrior', 'architect', 'matriarch'] as const;
export type HeroId = (typeof HERO_IDS)[number];

/** Each Hero's five Hero abilities, the two it starts with first. */
export const HERO_ABILITIES = {
  warrior: ['warCry', 'quarry', 'charge', 'breach', 'riposte'],
  architect: ['raisingDay', 'sanctuary', 'keystone', 'footings', 'buttress'],
  matriarch: ['highSummer', 'callToArms', 'stillness', 'honeyflow', 'lullaby'],
} as const;
export type HeroAbilityId = (typeof HERO_ABILITIES)[HeroId][number];

/** The forms a Hero ability comes in: as it starts, or in one of its two upgrades. */
export const FORMS = ['plain', 'first', 'second'] as const;
export type Form = (typeof FORMS)[number];

/** A Hero ability in a slot, in the form chosen for the hive. */
export interface HeroSlot {
  readonly ability: HeroAbilityId;
  readonly form: Form;
}

/** One of a Hero ability's two upgrades. */
export interface HeroUpgrade {
  readonly ability: HeroAbilityId;
  readonly form: Exclude<Form, 'plain'>;
}

/** What a Hero's tree has grown (#538): its abilities past the two it starts with, the upgrades bought, and the third slot. */
export interface HeroTree {
  readonly abilities: readonly HeroAbilityId[];
  readonly upgrades: readonly HeroUpgrade[];
  readonly slot: boolean;
}

/** One thing a Hero's tree grows, for its renown (#555). */
export type Growth = { readonly kind: 'ability'; readonly ability: HeroAbilityId } | ({ readonly kind: 'upgrade' } & HeroUpgrade) | { readonly kind: 'slot' };

/** What the player keeps of the Heroes from hive to hive: those whose item was picked, in order, every tree, and who leads the next hive (null: whoever leads this one). */
export interface Heroes {
  readonly picked: readonly HeroId[];
  readonly trees: Readonly<Record<HeroId, HeroTree>>;
  readonly next: { readonly id: HeroId; readonly slots: readonly HeroSlot[] } | null;
}

export const NO_TREE: HeroTree = { abilities: [], upgrades: [], slot: false };
export const NO_HEROES: Heroes = { picked: [], trees: { warrior: NO_TREE, architect: NO_TREE, matriarch: NO_TREE }, next: null };

/** A use of a Hero ability: the cells it is aimed at (none of one that isn't), the hive's seconds it still acts, the credited focus seconds before it may be set off again, and whether it has gone on from the cell it was aimed at. */
export interface HeroUse {
  readonly cells: readonly string[];
  readonly left: number;
  readonly wait: number;
  readonly moved?: true;
}

/** The Hero leading a hive. `own` is the cell whose Work the Lodge doesn't count: the last a Raising day in its second form was set off on. */
export interface HiveHero {
  readonly id: HeroId;
  readonly slots: readonly HeroSlot[];
  readonly uses: Readonly<Partial<Record<HeroAbilityId, HeroUse>>>;
  readonly own: string | null;
}
