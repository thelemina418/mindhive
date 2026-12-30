/**
 * The story's plates (spec 10, The story; ADR 0042): each a woodcut
 * (`scripts/story/`) and the words under it: the first three are nobody's, and
 * from the fourth they are Hekate's. Written with the author
 * on 2026-12-29. They set a mood and teach nothing: what the player must know
 * is on the cards (`Card.tsx`) and in the Grimoire.
 */
import type { STORIES } from '../engine/engine';
import { GATES } from './gates';
import acherontiaAfter from './story/acherontia-after.svg';
import acherontiaBefore from './story/acherontia-before.svg';
import aethinaAfter from './story/aethina-after.svg';
import aethinaBefore from './story/aethina-before.svg';
import architectTemple from './story/architect-temple.svg';
import architectWork from './story/architect-work.svg';
import braulaAfter from './story/braula-after.svg';
import braulaBefore from './story/braula-before.svg';
import combRestored from './story/comb-restored.svg';
import crossroads from './story/crossroads.svg';
import galleriaAfter from './story/galleria-after.svg';
import galleriaBefore from './story/galleria-before.svg';
import gateAfter from './story/gate-after.svg';
import gateBefore from './story/gate-before.svg';
import herSigil from './story/her-sigil.svg';
import insideOut from './story/inside-out.svg';
import matriarchCells from './story/matriarch-cells.svg';
import matriarchWinter from './story/matriarch-winter.svg';
import mellivoraAfter from './story/mellivora-after.svg';
import mellivoraBefore from './story/mellivora-before.svg';
import meropsAfter from './story/merops-after.svg';
import meropsBefore from './story/merops-before.svg';
import philanthusAfter from './story/philanthus-after.svg';
import philanthusBefore from './story/philanthus-before.svg';
import sheArrives from './story/she-arrives.svg';
import theCrown from './story/the-crown.svg';
import theDesk from './story/the-desk.svg';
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
  /** Set over the words where the plate has a name: a gate's, on its own, after George Ripley's twelve. */
  readonly title?: string;
  /** Her words, a line to each breath she takes, or where a Hero is met, theirs and hers by turns. */
  readonly says: string | readonly Line[];
}


/** The Opening: the desk the player left, what comes before the Gate, then the Gate itself. The title page is before it (`TitlePage.tsx`). */
export const OPENING: readonly Plate[] = [
  {
    art: theDesk,
    shows: 'A desk at night, a book open at one written line and the chair empty. Whoever sat there is made of bees, and is leaving by the window, a bee at a time, for a small bare oak against the moon.',
    says: 'You sat down to do one thing. Then something buzzed, and part of you got up to see what it was. Then another part. By evening there was no one left at the desk.',
  },
  {
    art: theWaste,
    shows: 'A small snake crosses cracked ground towards a vast bare oak, a doorway dark in its trunk.',
    says: 'They had a home once, all of them. Everything that lived here lived by the Oak. Its roots drank the dark, its crown held up the stars, and in its heart there were many bees, busy and happy.',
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
    shows: 'The snake lies in a ring, its tail at its mouth, and within it is comb, its middle cell full of honey.',
    says: 'This is the inside of you, turned out. That light is your attention. The hollows have swallowed the rest. Set it down, and we’ll begin.',
  },
  {
    art: gateBefore,
    shows: 'An arch in the Oak’s roots, full of fire. The snake rears up before it, the bee standing on its brow.',
    title: GATES.propylaia,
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
      title: GATES.propylaia,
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
  crossroads: [
    {
      art: crossroads,
      shows: 'A hall in the Oak’s roots, Hekate’s wings spread over it. Six doors stand round it, each onto another world: a sea, mountains, stars, a meadow, a wood in snow, the dark underground. A cell of honey is its hearth, and about it sit a hound, a hare, an owl, a toad, a mouse, a hedgehog and a beetle. The snake has just come in.',
      title: 'The Crossroads',
      says: 'They call this a crossroads. I call it home. Every world I keep has a door here, and everyone round the honey came in lost by one of them. Sit down, little one. We’ll choose the next door when you’re warm.',
    },
  ],
  'lilith-before': [
    {
      art: galleriaBefore,
      shows: 'A wall of comb with a ragged hole in it. A great pale grub comes out of the hole, a cell of honey in its jaws, trailing silk. Smaller ones look out all round. The snake looks up at it, Hekate on its brow.',
      title: GATES.lilith,
      says: 'Listen. That small, dry sound is Galleria, eating. It has never once been in a hurry. A little wax, then a little more, and one day you lean on a wall that isn’t there.',
    },
  ],
  'lilith-after': [
    {
      art: galleriaAfter,
      shows: 'The silk hangs cut open from top to foot, and in it seven cells of honey shine. Many small moths stream up out of it and away. The snake looks in, its old skin behind it.',
      title: GATES.lilith,
      says: 'It had spun your comb into silk and wrapped the dark in it. We cut it open, and there was your honey, still warm. Leave the old skin, little one. You’ve outgrown it. Did you think it hated you? It was only hungry, in a thousand places at once.',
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
  comb: [
    {
      art: combRestored,
      shows: 'The comb in Hekate’s hall, whole again under the Oak’s own beams, a store of honey at its middle and bees coming home to it. The snake looks up at it, Hekate on its brow.',
      title: 'The Old Comb',
      says: 'There. Hear it? It hums the same note as yours. Two homes, little one, and only one of you, so one will always be asleep while the other works. Don’t pity the sleeper. It wakes the moment you want it.',
    },
  ],
  'gamaliel-before': [
    {
      art: braulaBefore,
      shows: 'The coiled snake, its eyes heavy. A huge bristling louse sits on its brow where Hekate stood, all its legs round it, drinking the honey at its lips.',
      title: GATES.gamaliel,
      says: 'Braula is so small you’ll feel foolish for minding. It rides on your shoulder and eats from your mouth, and after a while you can’t say which of you was hungry.',
    },
  ],
  'gamaliel-after': [
    {
      art: braulaAfter,
      shows: 'Hekate stands on the snake’s brow again, wings spread. Its eyes are open and the honey at its lips is its own. On the skin it has shed sits a louse, tiny.',
      title: GATES.gamaliel,
      says: 'It went off with the old skin. It never could tell the two of you apart. One hunger now, little one, and it’s yours. I’d almost forgotten the sound of a creature wanting only what it wants.',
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
  'samael-before': [
    {
      art: acherontiaBefore,
      shows: 'A hawkmoth as wide as the trunk, a skull on its back, goes up through the hive’s own door towards the honey. The guards on either side look away. The snake and Hekate watch from the foot.',
      title: GATES.samael,
      says: 'This one comes in by the front door, smelling of home. Your own guards will step aside for it. It wears a skull on its back, and no one likes to mention it.',
    },
  ],
  'samael-after': [
    {
      art: acherontiaAfter,
      shows: 'The same door, its guards turned to face whoever comes in. The moth’s wings and skull lie on the floor like a dropped cloak. The snake, risen between them, speaks, and Hekate listens.',
      title: GATES.samael,
      says: 'It spoke in your voice so well that you answered it for years. Now the voice is only yours. Say something. I’d like to hear it.',
    },
  ],
  'aarab-zaraq-before': [
    {
      art: meropsBefore,
      shows: 'A great masked bird on a branch of the Oak, a bee heavy with honey held in its beak. Loose wings drift down past the snake and Hekate, who look up.',
      title: GATES['aarab-zaraq'],
      says: 'Merops is the loveliest thing in this tree. You’ll look up. Everyone looks up. It will take you on the wing and beat you on a branch until the venom’s gone.',
    },
  ],
  'aarab-zaraq-after': [
    {
      art: meropsAfter,
      shows: 'The bird’s bones lie in the grass, comb and one cell of honey between its ribs. Three flowers have grown up through them, and bees fly round. The snake has lifted its head to the open sky.',
      title: GATES['aarab-zaraq'],
      says: 'Let it lie. Beauty rots as honestly as anything, and see what’s already growing through it. You can look up now. The sky was never the trouble.',
    },
  ],
  'thagirion-before': [
    {
      art: aethinaBefore,
      shows: 'A dark beetle leans over one huge open cell, its forelegs on the rim. The honey in it has gone to froth and bubbles, slime runs from under it down the comb, and pale grubs crawl round it.',
      title: GATES.thagirion,
      says: 'Here is the middle of the Oak, and the best honey in it, gone sour. No one stole it. Someone made a good thing and left it open, meaning to come back.',
    },
  ],
  'thagirion-after': [
    {
      art: aethinaAfter,
      shows: 'Comb sealed cell by cell, and three bees at the last one open, bright with honey. The snake lies in a ring round all of it, white from end to end, Hekate on its brow.',
      title: GATES.thagirion,
      says: 'Sealed, every cell of it. It will keep a thousand years now, if you ask it to. And look at you, little one. White as new wax.',
    },
  ],
  'golachab-before': [
    {
      art: philanthusBefore,
      shows: 'A wasp with a pale crown marked on its brow holds a bee gently in its forelegs. Under it a burrow goes down into the ground, and in each room off it two bees lie still beside a curled grub.',
      title: GATES.golachab,
      says: 'Its name means lover of flowers. It won’t kill you. It will sting you quiet, carry you home and feed you to its children, and you’ll call that being needed.',
    },
  ],
  'golachab-after': [
    {
      art: philanthusAfter,
      shows: 'The white snake rears up out of the burrow, fangs bared, Hekate huge on its brow. Bees climb out of the ground and away on every side. The wasp, small now, drinks at a flower.',
      title: GATES.golachab,
      says: 'Feel that? That’s your own anger, with no one else’s hand on it. Keep it fed. You’ll want it where we’re going.',
    },
  ],
  'ghagsheblah-before': [
    {
      art: mellivoraBefore,
      shows: 'A honey badger fills the Oak’s torn trunk, white-backed and black-faced, its claws in the comb and its jaws over a cell of honey. Bees sting its back, and it hasn’t noticed.',
      title: GATES.ghagsheblah,
      says: 'Mellivora can be stung a hundred times and not put the honey down. I’ve always half admired it. It will break the whole Oak open for one mouthful, and it has never once been full.',
    },
  ],
  'ghagsheblah-after': [
    {
      art: mellivoraAfter,
      shows: 'The top of the Oak under the stars. The white snake sleeps, wound round the last branch, and the badger on the next. Hekate looks across the dark at a far, six-sided light, where someone small sits on a throne.',
      title: GATES.ghagsheblah,
      says: 'That’s as high as the branches go. Past here there is a gap, and no one climbs a gap. Do you see the light on the other side? I know who that is. Sleep first, little one.',
    },
  ],
};

/** The old comb at the crossroads before it is restored (#693): what is drawn, and what Hekate says of it. */
export const OLD_COMB = {
  shows: 'An old comb hung in the hall between the Oak’s roots, held up by heavy beams. Its middle is torn out and webs hang in its corners.',
  says: '“I hung this one for a long winter, when one hive wasn’t enough. It’s torn, but lean on it. Feel that? It would hold again, if you fed it.”',
} as const;
