/**
 * The story's plates (spec 10, The story; ADR 0042): each a woodcut
 * (`scripts/story/`) and the words under it: the first two are nobody's, and
 * from the third they are Hekate's. Written with the author
 * on 2026-12-29. They set a mood and teach nothing: what the player must know
 * is on the cards (`Card.tsx`) and in the Grimoire.
 */
import type { STORIES } from '../engine/engine';
import architectTemple from './story/architect-temple.svg';
import architectWork from './story/architect-work.svg';
import gateAfter from './story/gate-after.svg';
import gateBefore from './story/gate-before.svg';
import herSigil from './story/her-sigil.svg';
import insideOut from './story/inside-out.svg';
import matriarchCells from './story/matriarch-cells.svg';
import matriarchWinter from './story/matriarch-winter.svg';
import sheArrives from './story/she-arrives.svg';
import theCrown from './story/the-crown.svg';
import theRot from './story/the-rot.svg';
import theWaste from './story/the-waste.svg';
import warriorSting from './story/warrior-sting.svg';
import warriorWatch from './story/warrior-watch.svg';

/** One line of a meeting: who says it, and what. */
export type Line = readonly [who: string, says: string];

export interface Plate {
  /** The woodcut's file. */
  readonly art: string;
  /** What it shows, for a reader who can't see it. */
  readonly shows: string;
  /** Set over the words where the plate has a name: the game's on the first, a gate's on its own, after George Ripley's twelve. */
  readonly title?: string;
  /** Her words, a line to each breath she takes, or where a Hero is met, theirs and hers by turns. */
  readonly says: string | readonly Line[];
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
    says: 'Then the rot came. It began out of sight, deep in the wood, and hollowed the Oak from the inside, ring by ring. The leaves went first, and then the bees went quiet. Whatever slept among the roots woke up cold, and left.',
  },
  {
    art: sheArrives,
    shows: 'A bee flies out of the hollow, two small flames on her feelers. The snake lifts its head to her.',
    says: 'Poor, lost little one. Alone in the shell of a world gone to ruin. You used to rest your head under these old roots. Hold still. I watched it all go, and nothing I knew could stop it.',
  },
  {
    art: herSigil,
    shows: 'Hekate’s sigil: one unbroken line folded into a six-sided maze, and in the middle of it a bee with two flames on her feelers.',
    says: 'I am Hekate of the Secret Hive, keeper of the gates of the sacred Oak, and I hold the key to the mysteries of the inner sweetness.\n…\nIt has been some time since I had anyone to say that to.',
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
    shows: 'An arch in the Oak’s roots, full of fire. The snake rears up before it, the bee standing on its brow.',
    title: FIRST_GATE,
    says: 'Twelve gates climb the Oak, little one, and each of them is a trial. The first is fire. Walk in with everything you’re carrying. What’s truly yours won’t burn.',
  },
];

const HEKATE = 'Hekate';

/** What is told at each hollow, and as each Hero is met (`STORIES`; ADR 0043). */
export const TELLINGS: Readonly<Record<(typeof STORIES)[number], readonly Plate[]>> = {
  'propylaia-after': [
    {
      art: gateAfter,
      shows: 'The fire is out. The snake goes in under the arch, where a way of cells climbs into the dark. Its old skin lies behind it.',
      title: FIRST_GATE,
      says: 'Look how little is left, and how lightly you carry it. That pale thing behind you is your skin. Don’t go back for it. Only one of us ever did.',
    },
  ],
  'warrior-met': [
    {
      art: warriorSting,
      shows: 'In the burnt-out Gate a scarred bee, one feeler broken short, levels a barbed sting as long as itself. Its point is at the snake’s throat. Hekate stands on the snake’s brow, looking the bee in the eye.',
      says: [
        ['Warrior', 'That’s close enough. Nobody gets past me.'],
        [HEKATE, 'The gate has burnt down, you know.'],
        ['Warrior', 'I haven’t.'],
        [HEKATE, 'So I see. Put the sting down. It’s only me.'],
        ['Warrior', '…Since when do you have a snake?'],
      ],
    },
    {
      art: warriorWatch,
      shows: 'The Gate as it was: the Warrior stands guard in the arch, facing out, the sting upright beside it. Behind it the dark is full of eyes.',
      says: [
        ['Warrior', 'Nine summers I stood here, facing out. It came from behind me.'],
        [HEKATE, 'It came from behind all of us.'],
        ['Warrior', 'I never once turned around.'],
        [HEKATE, 'Then turn around now.'],
      ],
    },
  ],
  'architect-met': [
    {
      art: architectWork,
      shows: 'Among torn comb and silk, a bee with feelers set like a pair of compasses bends over one shining cell. The snake has come up close to look, Hekate on its brow.',
      says: [
        [HEKATE, 'There you are. The whole Oak has come down, you know.'],
        ['Architect', 'Has it? You’re standing in my light.'],
        [HEKATE, 'I’m the only light there is.'],
        ['Architect', 'Then a little to the left.'],
      ],
    },
    {
      art: architectTemple,
      shows: 'The Oak as it was: high in the trunk a six-sided temple shines, Hekate’s sigil for its window, and among the roots far under it a small snake has lifted its head to look.',
      says: [
        [HEKATE, 'This one built my temple. Forty summers, and never once asked what it was for.'],
        ['Architect', 'The sixth wall is out by a hair. I think about it most days.'],
        [HEKATE, 'It shone, little one. You could see it from the roots.'],
        ['Architect', '…Is there any more wax?'],
      ],
    },
  ],
  'matriarch-met': [
    {
      art: matriarchCells,
      shows: 'An old bee, its eyes shut and three cells for a crown, leans over rows of empty comb. A louse sits on its shoulder. The snake looks up at it, Hekate on its brow.',
      says: [
        ['Matriarch', 'Hush. They’ve only just gone down.'],
        [HEKATE, 'There’s nobody in these cells.'],
        ['Matriarch', 'There will be.'],
        [HEKATE, 'And the louse on your shoulder?'],
        ['Matriarch', 'It was hungry.'],
      ],
    },
    {
      art: matriarchWinter,
      shows: 'The Oak in deep snow, a hollow in its trunk. Under the comb hung there the whole hive is drawn into one ball, every head turned to the Matriarch asleep in the warm middle.',
      says: [
        [HEKATE, 'The worst winter the Oak ever had, little one. Nine hundred of them in one hollow, and all nine hundred saw the spring.'],
        ['Matriarch', 'They kept close. I only told them it would end.'],
        [HEKATE, 'And who told you?'],
        ['Matriarch', '…Nobody has ever asked me that.'],
      ],
    },
  ],
};
