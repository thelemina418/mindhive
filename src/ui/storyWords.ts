/**
 * The story's plates (spec 10, The story; ADR 0042): each a woodcut
 * (`scripts/story/`) and what Hekate says under it. Written with the author
 * on 2026-12-29. They set a mood and teach nothing: what the player must know
 * is on the cards (`Card.tsx`) and in the Grimoire.
 */
import type { STORIES } from '../engine/engine';
import gateAfter from './story/gate-after.svg';
import gateBefore from './story/gate-before.svg';
import insideOut from './story/inside-out.svg';
import sheArrives from './story/she-arrives.svg';
import theCrown from './story/the-crown.svg';
import theRot from './story/the-rot.svg';
import theWaste from './story/the-waste.svg';

export interface Plate {
  /** The woodcut's file. */
  readonly art: string;
  /** What it shows, for a reader who can't see it. */
  readonly shows: string;
  /** Set over the words where the plate has a name: the game's on the first, a gate's on its own, after George Ripley's twelve. */
  readonly title?: string;
  readonly says: string;
}

const FIRST_GATE = 'The First Gate: Calcination';

/** The Opening: what comes before the Gate, then the Gate itself. */
export const OPENING: readonly Plate[] = [
  {
    art: theWaste,
    shows: 'A small snake crosses cracked ground towards a vast bare oak, a doorway dark in its trunk.',
    title: 'Mindhive',
    says: 'Everything that lived here lived by the Oak. Its roots drank the dark, its crown held up the stars, and in its heart there were many bees, busy and happy.',
  },
  {
    art: theRot,
    shows: 'Inside the trunk, torn comb hangs over the dark, and many small eyes look out of it at the snake.',
    says: 'Then the rot came. It began out of sight, deep in the wood, and hollowed the Oak from the inside, ring by ring. I watched it happen. Nothing I knew could stop it.',
  },
  {
    art: sheArrives,
    shows: 'A bee flies out of the hollow, two small flames on her feelers. The snake lifts its head to her.',
    says: 'Poor, lost little one. Alone in the shell of a world gone to ruin. Hold still. I am Hekate of the Secret Hive, and I keep the gates here.',
  },
  {
    art: theCrown,
    shows: 'The bee stands on the coiled snake’s brow, wings spread, as a crown. Its eyes are shut.',
    says: 'There. Now you have a crown, and I have someone to carry me. Close your eyes. I’ll show you what I see.',
  },
  {
    art: insideOut,
    shows: 'The snake lies in a ring, its tail at its mouth, and within it is comb with one drop of honey in the middle cell.',
    says: 'This is the inside of you, turned out. That light is your attention. The hollows have swallowed the rest. Set it down, and we’ll begin.',
  },
  {
    art: gateBefore,
    shows: 'An arch in the Oak’s roots, full of fire. The snake waits before it with the bee on its head.',
    title: FIRST_GATE,
    says: 'The first gate burns. It has no quarrel with you. It only wants whatever you were never going to use.',
  },
];

/** What is told at each hollow (`STORIES`). */
export const TELLINGS: Readonly<Record<(typeof STORIES)[number], readonly Plate[]>> = {
  'propylaia-after': [
    {
      art: gateAfter,
      shows: 'The fire is out. The snake goes in under the arch, where a way of cells climbs into the dark. Its old skin lies behind it.',
      title: FIRST_GATE,
      says: 'Look how little is left, and how lightly you carry it. That pale thing behind you is your skin. Don’t go back for it. Only one of us ever did.',
    },
  ],
};
