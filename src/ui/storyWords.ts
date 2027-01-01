/**
 * The story's plates (spec 10, The story; ADR 0042): each a woodcut
 * (`scripts/story/`) and the words under it: the first's are nobody's, and from
 * the second they are Hekate's. Written with the author on 2026-12-29 and
 * turned toward the Oak being mended on 2027-01-01. They set a mood and teach
 * nothing: what the player must know is on the cards (`Card.tsx`) and in the
 * Grimoire, which alone gives the gates' names (`gates.ts`).
 */
import { shellById, type NamedShellId, type STORIES } from '../engine/engine';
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
import crowned from './story/crowned.svg';
import galleriaAfter from './story/galleria-after.svg';
import galleriaBefore from './story/galleria-before.svg';
import gateAfter from './story/gate-after.svg';
import hekateComes from './story/hekate-comes.svg';
import matriarchCells from './story/matriarch-cells.svg';
import matriarchWinter from './story/matriarch-winter.svg';
import mellivoraAfter from './story/mellivora-after.svg';
import mellivoraBefore from './story/mellivora-before.svg';
import meropsAfter from './story/merops-after.svg';
import meropsBefore from './story/merops-before.svg';
import philanthusAfter from './story/philanthus-after.svg';
import philanthusBefore from './story/philanthus-before.svg';
import theOak from './story/the-oak.svg';
import warriorSting from './story/warrior-sting.svg';
import warriorWatch from './story/warrior-watch.svg';

/** One line of a meeting: who says it, and what. */
export type Line = readonly [who: string, says: string];

export interface Plate {
  /** The woodcut's file. */
  readonly art: string;
  /** What it shows, for a reader who can't see it. */
  readonly shows: string;
  /** Set over the words where the plate has a name: the hollow's own, or the place's. */
  readonly title?: string;
  /** Her words, a line to each breath she takes, or where a Hero is met, theirs and hers by turns. */
  readonly says: string | readonly Line[];
}

/** A hollow's own name, over what is told there. */
const named = (id: NamedShellId): string => shellById(id).name;

/** The Opening: the Oak and what became of it, Hekate, and the one cell a breath is enough to make. The title page is before it (`TitlePage.tsx`), and the map after. */
export const OPENING: readonly Plate[] = [
  {
    art: theOak,
    shows: 'A vast bare oak against the moon, an empty cell in its trunk. Its last leaves lie on the ground, and a small snake crosses among them.',
    says: 'Everything here lived by the Oak once. Its roots drank the dark, its crown held up the stars, and in its heart there were bees, busy and happy. Then the rot came, deep in the wood where no one was looking. The leaves went first. Then the bees went quiet.',
  },
  {
    art: hekateComes,
    shows: 'A bee comes out of the dark hollow in the trunk, light all round her and two small flames on her feelers. The snake lifts its head to her.',
    says: 'Poor, lost little one. Hold still. You used to rest your head under these old roots. I was here when the Oak was full, and I watched it all go quiet.\nI am Hekate of the Secret Hive, keeper of the keys and gates of the sacred Oak, and of the mysteries of the inner sweetness.\n…\nIt has been some time since I had anyone to say that to.',
  },
  {
    art: crowned,
    shows: 'The snake lies in a ring, its tail at its mouth and its eyes shut, and Hekate stands on its brow as a crown. Within the ring is comb, fading at its edges, and in the middle of it one cell shines with honey.',
    says: 'Now you have a crown, and I have someone to carry me. Close your eyes. Follow one breath in, and all the way out.\n…\nThere. Did you feel that? Hold on to it. It’s enough for me to forge one new cell, and from one cell we can build a hive. This hollow first, then the next one up, until the whole Oak hums.',
  },
];

const HEKATE = 'Hekate';

/** What is told at each hollow, and as each Hero is met (`STORIES`; ADR 0043). */
export const TELLINGS: Readonly<Record<(typeof STORIES)[number], readonly Plate[]>> = {
  'propylaia-after': [
    {
      art: gateAfter,
      shows: 'The Gate’s comb whole under its arch, honey in the middle of it and bees coming home. The snake goes in, Hekate on its brow, and its old skin lies behind it.',
      title: named('propylaia'),
      says: 'Listen. That’s the first hum these roots have had in years. Hear how far up it carries? Leave your old skin by the door, little one. You’ve outgrown it.',
    },
  ],
  'warrior-met': [
    {
      art: warriorSting,
      shows: 'Under the Gate’s arch a scarred bee, one feeler broken short, levels a barbed sting as long as itself. Its point is at the snake’s throat. Hekate stands on the snake’s brow, looking the bee in the eye.',
      says: [
        ['Warrior', 'That’s close enough. Nobody gets past me.'],
        [HEKATE, 'There’s been nobody to get past you for years.'],
        ['Warrior', 'There’s you.'],
        [HEKATE, 'It’s only me. Put the sting down.'],
        ['Warrior', '…Since when do you have a snake?'],
      ],
    },
    {
      art: warriorWatch,
      shows: 'The Gate as it was: the Warrior stands guard in the arch, facing out, the sting upright beside it. Behind it the dark is full of eyes.',
      says: [
        ['Warrior', 'Nine summers I stood here, facing out. It came from behind me, and I never once turned around.'],
        [HEKATE, 'Then turn around now. There’s a hive behind you.'],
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
      shows: 'A wall of comb with a ragged hole in it. A great pale grub comes out of the hole, a cell of honey in its jaws. Smaller ones look out all round. The snake looks up at it, Hekate on its brow.',
      title: named('lilith'),
      says: 'Listen. That small, dry sound is Galleria, eating. It has never once been in a hurry. A little wax, then a little more, and one day you lean on a wall that isn’t there.',
    },
  ],
  'lilith-after': [
    {
      art: galleriaAfter,
      shows: 'The silk hangs cut open from top to foot, and in it seven cells of honey shine. Many small moths stream up out of it and away. The snake looks in, its old skin behind it.',
      title: named('lilith'),
      says: 'There was your honey, still warm under all that silk. Let the moths go. They were only hungry, and there’s old comb enough in this tree to keep them busy. An Oak needs someone to clear away what’s finished.',
    },
  ],
  'architect-met': [
    {
      art: architectWork,
      shows: 'Among torn comb, a bee with feelers set like a pair of compasses bends over one shining cell. The snake has come up close to look, Hekate on its brow.',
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
      shows: 'The coiled snake, its eyes heavy. A huge bristling louse sits on its brow where Hekate stood, its legs round it, one of them hooked into the honey at its lips.',
      title: named('gamaliel'),
      says: 'Braula is so small you’ll feel foolish for minding. It rides on your shoulder and eats from your mouth, and after a while you can’t say which of you was hungry.',
    },
  ],
  'gamaliel-after': [
    {
      art: braulaAfter,
      shows: 'Hekate stands on the snake’s brow again, wings spread. Its eyes are open and the honey at its lips is its own. On the skin it has shed sits a louse, tiny.',
      title: named('gamaliel'),
      says: 'It went off with the old skin, and it’ll do no harm down there. One hunger now, little one, and it’s yours. See how much further the honey goes? There’s enough to start on the next hollow.',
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
      title: named('samael'),
      says: 'This one comes in by the front door, smelling of home. Your own guards will step aside for it. It wears a skull on its back, and no one likes to mention it.',
    },
  ],
  'samael-after': [
    {
      art: acherontiaAfter,
      shows: 'The same door, its guards turned to face whoever comes in. The moth’s wings and skull lie on the floor like a dropped cloak. The snake, risen between them, speaks, and Hekate listens.',
      title: named('samael'),
      says: 'It spoke in your voice so well that you answered it for years. Now your guards know you, and a door is a door again. Say something. I’d like the whole Oak to hear it.',
    },
  ],
  'aarab-zaraq-before': [
    {
      art: meropsBefore,
      shows: 'A great masked bird on a branch of the Oak, a bee heavy with honey held in its beak. Loose wings drift down past the snake and Hekate, who look up.',
      title: named('aarab-zaraq'),
      says: 'Merops is the loveliest thing in this tree. You’ll look up. Everyone looks up. It will take you on the wing and beat you on a branch until the venom’s gone.',
    },
  ],
  'aarab-zaraq-after': [
    {
      art: meropsAfter,
      shows: 'The bird’s bones lie in the grass, comb and one cell of honey between its ribs. Three flowers have grown up through them, and bees fly round. The snake has lifted its head to the open sky.',
      title: named('aarab-zaraq'),
      says: 'Let it lie. Three flowers through it already, and the bees will want those. You can look up now. The sky was never the trouble.',
    },
  ],
  'thagirion-before': [
    {
      art: aethinaBefore,
      shows: 'A dark beetle leans over one huge open cell, its forelegs on the rim. The honey in it has gone to froth and bubbles, slime runs from under it down the comb, and pale grubs crawl round it.',
      title: named('thagirion'),
      says: 'Here is the middle of the Oak, and the best honey in it, gone sour. No one stole it. Someone made a good thing and left it open, meaning to come back.',
    },
  ],
  'thagirion-after': [
    {
      art: aethinaAfter,
      shows: 'Comb sealed cell by cell, and three bees at the last one open, bright with honey. The snake lies in a ring round all of it, white from end to end, Hekate on its brow.',
      title: named('thagirion'),
      says: 'Sealed, every cell of it. It will keep a thousand years. Now put your head to the wood. That’s sap. The middle of the Oak is alive again, and it’s feeding both ends. And look at you, little one. White as new wax.',
    },
  ],
  'golachab-before': [
    {
      art: philanthusBefore,
      shows: 'A wasp with a pale crown marked on its brow holds a bee gently in its forelegs. Under it a burrow goes down into the ground, and in each room off it two bees lie still beside a curled grub.',
      title: named('golachab'),
      says: 'Its name means lover of flowers. It won’t kill you. It will sting you quiet, carry you home and feed you to its children, and you’ll call that being needed.',
    },
  ],
  'golachab-after': [
    {
      art: philanthusAfter,
      shows: 'The white snake rears up out of the burrow, fangs bared, Hekate huge on its brow. Bees climb out of the ground and away on every side. The wasp, small now, drinks at a flower.',
      title: named('golachab'),
      says: 'Feel that? That’s your own anger, with no one else’s hand on it. Keep it fed. And look, the wasp has gone to the flowers. Most things in the Oak had a place, before they took too much.',
    },
  ],
  'ghagsheblah-before': [
    {
      art: mellivoraBefore,
      shows: 'A honey badger fills the Oak’s torn trunk, white-backed and black-faced, its claws in the comb and its jaws over a cell of honey. Bees sting its back, and it hasn’t noticed.',
      title: named('ghagsheblah'),
      says: 'Mellivora can be stung a hundred times and not put the honey down. I’ve always half admired it. It will break the whole Oak open for one mouthful, and it has never once been full.',
    },
  ],
  'ghagsheblah-after': [
    {
      art: mellivoraAfter,
      shows: 'The top of the Oak under the stars. The white snake sleeps, wound round the last branch, and the badger on the next. Hekate looks across the dark at a far, six-sided light, where someone small sits on a throne.',
      title: named('ghagsheblah'),
      says: 'That’s as high as the branches go, and there are leaves on them. Let the badger sleep. It dug a dozen good burrows on the way up, and someone will want them. Past here there’s a gap, and no one climbs a gap. Do you see the light on the other side? I know who that is. Sleep first, little one.',
    },
  ],
};

/** The old comb at the crossroads before it is restored (#693): what is drawn, and what Hekate says of it. */
export const OLD_COMB = {
  shows: 'An old comb hung in the hall between the Oak’s roots, held up by heavy beams. Its middle is torn out and webs hang in its corners.',
  says: '“I hung this one for a long winter, when one hive wasn’t enough. It’s torn, but lean on it. Feel that? It would hold again, if you fed it.”',
} as const;
