/**
 * A hive's Hero in the game state (spec 09, Heroes; ADR 0039): who leads it,
 * the Hero abilities in its slots, each in one of its forms, and what each
 * use has left. Types and constants only; `state.ts` re-exports them.
 */

/** The Heroes (GLOSSARY.md, Hero). */
export const HERO_IDS = ['warrior', 'architect', 'matriarch'] as const;
export type HeroId = (typeof HERO_IDS)[number];

/** Each Hero's three Hero abilities, the one it starts with first. */
export const HERO_ABILITIES = {
  warrior: ['warCry', 'quarry', 'charge'],
  architect: ['raisingDay', 'sanctuary', 'keystone'],
  matriarch: ['highSummer', 'callToArms', 'stillness'],
} as const;
export type HeroAbilityId = (typeof HERO_ABILITIES)[HeroId][number];

/** The forms a Hero ability comes in: as it starts, or one side of its fork. */
export const FORMS = ['plain', 'first', 'second'] as const;
export type Form = (typeof FORMS)[number];

/** A Hero ability in a slot, in the form chosen for the hive. */
export interface HeroSlot {
  readonly ability: HeroAbilityId;
  readonly form: Form;
}

/** A use of a Hero ability: the cells it is aimed at (none of one that isn't), the hive's seconds it still acts, and the credited focus seconds before it may be set off again. */
export interface HeroUse {
  readonly cells: readonly string[];
  readonly left: number;
  readonly wait: number;
}

/** The Hero leading a hive. `own` is the cell whose Work the Lodge doesn't count: the last a Raising day in its second form was set off on. */
export interface HiveHero {
  readonly id: HeroId;
  readonly slots: readonly HeroSlot[];
  readonly uses: Readonly<Partial<Record<HeroAbilityId, HeroUse>>>;
  readonly own: string | null;
}
