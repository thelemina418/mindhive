/** The Heroes' numbers (spec 09, Heroes; ADR 0039), every one a first guess: `TUNING.heroes`. Split from tuning.ts for its length. */
import type { HeroAbilityId } from './hero-state';

/** A number, or anything else, for each of an ability's forms: plain, then its two upgrades. */
type Forms<V = number> = [V, V, V];

export const HERO_TUNING = {
  /** The slots a Hero starts with, and as many abilities to fill them. */
  slots: 2,
  /** The abilities that go to a cell. */
  aimed: ['quarry', 'sanctuary', 'raisingDay', 'keystone', 'breach', 'lullaby'],
  /** A use's cooldown, in minutes of credited focus: `cell` for one aimed at a cell that acts for less than that, `other` for the rest. */
  cooldown: { cell: 50, other: 100 },
  /** The passives: the minutes each cell taken cuts off a Warrior's cooldowns, how many Works an Architect's hive may have past those its Lodge allows, and the bees a Matriarch's hive begins with, × this. */
  warrior: 5,
  architect: 2,
  matriarch: 1.5,
  /** The minutes of the hive's time each ability acts. */
  minutes: {
    warCry: [10, 20, 5],
    quarry: [25, 25, 25],
    charge: [10, 20, 10],
    breach: [25, 25, 25],
    riposte: [15, 25, 15],
    sanctuary: [25, 25, 50],
    raisingDay: [25, 25, 25],
    keystone: [50, 50, 50],
    footings: [25, 25, 25],
    buttress: [25, 25, 25],
    highSummer: [10, 20, 10],
    callToArms: [10, 20, 10],
    stillness: [15, 25, 15],
    honeyflow: [10, 20, 10],
    lullaby: [25, 25, 25],
  } satisfies Record<HeroAbilityId, Forms>,
  /** Soldiers strike × this. */
  warCry: [2, 2, 3] as Forms,
  /** The cell takes × this. */
  quarry: 2,
  /** The cell a Breach is aimed at turns nothing away; the cells beside it in its first form, and those it goes on to in its second, turn away this share less. */
  breach: 0.2,
  /** Each husk that dies on wax costs the front `strike` minutes of the strike it is under, and in its second form cuts `cools` minutes off every cooldown. */
  riposte: { strike: 1, cools: 1 },
  /** The share of a Raising day's work the cells beside it gain. */
  raisingDay: 0.5,
  /** What a Work adds is × this. */
  keystone: [2, 2, 3] as Forms,
  /** The walls a cell taken under Footings starts with. */
  footings: [1, 2, 1] as Forms,
  /** Wax is laid × `faster`, and in its second form a cell holds `walls` more. */
  buttress: { faster: 2, walls: 1 },
  /** Bees hatch, and train, × this as fast. */
  highSummer: 4,
  /** The share of the workers crowding the honey a Call to arms takes. */
  callToArms: 0.25,
  /** What a deposit gives under a Honeyflow, × this. */
  honeyflow: [1, 1, 2] as Forms,
  /** What a Hero's tree costs in renown (`hero-trees.ts`; #555): its third ability, its fourth and its fifth, each upgrade, and the third slot. */
  tree: { abilities: [3, 4, 5], upgrade: 2, slot: 4 },
  /** The renown a shell banished gives the Hero that led: `base`, and 1 more each `every` places up the ladder. */
  renown: { base: 2, every: 2 },
};
