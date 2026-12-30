/**
 * What the Grimoire says of each hollow (#677): the animal it is named for,
 * which is true of the animal; the step of George Ripley's twelve its gate is
 * named for; and, once it is freed, what it means here, plainly, for a player
 * who would rather be told. Hekate says none of it (ADR 0042). Nothing past
 * Mellivora has a meaning written yet (#636).
 */
import type { NamedShellId } from '../engine/engine';

export interface HollowWords {
  /** The animal. The Gate has none. */
  readonly animal?: string;
  /** The step its gate is named for. */
  readonly gate: string;
  /** What it means here, told once it is freed. */
  readonly means?: string;
  /** A rule of its own. */
  readonly rule?: string;
}

export const HOLLOW_WORDS: Readonly<Record<NamedShellId, HollowWords>> = {
  propylaia: {
    gate: 'George Ripley, an alchemist of the 1400s, wrote of the work as twelve gates to be passed. This is the first: what can burn is burned to ash, so that only what can’t is left.',
    means: 'Most of what you lose at the start was never going to happen: the plans, the somedays, the things kept in case. They burn well. What’s left is small and plain, and it’s enough to begin with.',
  },
  lilith: {
    animal: 'The greater wax moth, *Galleria mellonella*. It lays its eggs in a hive at night, and the young tunnel through the comb and leave it in webs of silk. A strong hive throws them out. A weak one is eaten.',
    gate: 'For George Ripley, an alchemist of the 1400s, this was the second of twelve steps: what was hard is turned to water, so it can be made into something else.',
    means: 'Attention is seldom broken. It’s nibbled, a minute here and a minute there, none of them worth minding, until you lean on it and it isn’t there. Nothing Galleria ate was gone, though. It only had to be cut loose.',
  },
  gamaliel: {
    animal: 'The bee louse, *Braula coeca*: a wingless fly, about the size of a pinhead. It rides on a bee’s back and climbs down to take food from its mouth. It likes a queen best of all.',
    gate: 'The third step. The fine is parted from the coarse, and each is kept by itself.',
    means: 'Some hungers aren’t yours. They ride in on something else, ask in your voice, and get fed because they’re small. You don’t have to starve them. You only have to look, and see which of you is asking.',
  },
  samael: {
    animal: 'The death’s-head hawkmoth, *Acherontia atropos*. It walks into a hive at night, smelling much as the bees do and squeaking as a queen might, and drinks its fill of honey. The mark on its back looks like a skull.',
    gate: 'The fourth step. Two things that were parted are joined, and can’t be told apart again.',
    means: 'The costliest distractions look like work, or sound like you. They know the way in, and nobody stops them. A thicker wall won’t help. Knowing your own voice will.',
  },
  'aarab-zaraq': {
    animal: 'The European bee-eater, *Merops apiaster*, as bright a bird as there is. It catches bees in the air, then beats and rubs each one on a branch until the venom’s gone, and swallows it.',
    gate: 'The fifth step. What has died is left to rot, as a seed does in the ground, because nothing new will grow until it has.',
    means: 'Some things take you because they’re beautiful, and that’s no fault in them or in you. But nobody can live looking up. Let a thing be over when it’s over, and something will grow where it lay.',
  },
  thagirion: {
    animal: 'The small hive beetle, *Aethina tumida*. Its young tunnel through stored honey and foul it, until it froths and runs out of the comb. Bees will leave a hive that has gone that way.',
    gate: 'The sixth step. What was soft and running sets firm, and turns white.',
    means: 'Good work spoils when it’s left open. Nobody harms it. It’s only nearly done, for too long. Finish a thing and seal it, and it keeps. A lot of what weighs on you is something good with its lid off.',
  },
  golachab: {
    animal: 'The beewolf, *Philanthus triangulum*, a wasp whose name means lover of flowers. It stings a honeybee still, carries it home, and stores it underground, alive, for its young to eat.',
    gate: 'The seventh step. The work is fed, a little at a time, so that it has something to grow on.',
    means: 'Being needed feels a good deal like being loved, up to the day you find you can’t move. Anger is how you find out. It needn’t be aimed at anyone. It only has to get you up, and out.',
  },
  ghagsheblah: {
    animal: 'The honey badger, *Mellivora capensis*. Its skin is thick, and so loose that it can turn round inside it. It tears a nest open and eats the brood and the honey while the bees sting.',
    gate: 'The eighth step. What was heavy rises as vapour, and comes down again clean.',
    means: 'There’s nothing wrong with wanting more. But the badger has never finished a meal, because it has never noticed one. You’ve gathered a good deal by now. Stay where you are a while, and taste it.',
  },
  choronzon: {
    animal: 'Nosema, a spore that lives in a bee’s gut. A sick bee looks like any other and goes on working. It only tires sooner and dies younger, and the hive dwindles before anyone sees why.',
    gate: 'The ninth step. A little leaven is put in, as it is in bread, and works through the whole.',
    rule: 'It scatters the beeline: none can be drawn here.',
  },
  satariel: {
    animal: 'The mite *Varroa destructor*. It breeds on the young in their sealed cells, and carries sickness from bee to bee. Few hives live long with it and no help.',
    gate: 'The tenth step. The work is raised up, to more than it was.',
  },
  ghagiel: {
    animal: 'The bear. It comes for the brood as much as for the honey, and takes the nest apart to reach them. Stings slow it down very little.',
    gate: 'The eleventh step. The work grows of itself, as a fire does when there’s more to burn.',
  },
  thaumiel: {
    animal: 'The giant hornet, *Vespa mandarinia*. A few dozen can empty a hive in hours. Some bees have an answer: hundreds close round one hornet and shiver, until it dies of the heat.',
    gate: 'The last step. A grain of the finished stone is thrown on common metal, and turns it to gold.',
  },
};
