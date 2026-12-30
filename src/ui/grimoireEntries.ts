/**
 * The Grimoire's words (spec 03, Grimoire): every concept's entry, in plain,
 * dry sentences in the glossary's terms, and the words of the plate "The
 * map". The marks each page draws are `GrimoireMarks.tsx`'s.
 */
import { byLaterShell, DEMON_CLASS, regnumMilestone, roman, shellById, TUNING, VOW_LEVELS, VOW_RULES, type Concept, type DemonKind, type HeroId, type NamedShellId } from '../engine/engine';
import { turnsLine } from './classWords';
import { HERO_RELICS, HERO_NAMES, HERO_STORIES, PASSIVE_LINES } from './heroWords';
import { vowRule } from './vowWords';
import { capitalise, word } from './words';

/** One entry's words: a title and its paragraphs, at most about 80 words in all. */
export interface Entry {
  readonly title: string;
  readonly body: readonly string[];
}

/** A Hero's entry: its story, word for word, and what it always gives. */
const hero = (id: HeroId): Entry => ({ title: HERO_NAMES[id], body: [HERO_STORIES[id], `Won by ${HERO_RELICS[id]}. ${PASSIVE_LINES[id]}.`] });

/** The plate "The map" (#307): the key to the map's marks, listed after the Opening and always there, like it. It is the UI's alone, so it carries no unseen dot. */
export const MAP_PLATE = 'The map';

/** A page the Grimoire opens: an entry, or the map's plate. */
export type Page = Concept | typeof MAP_PLATE;

/** The map plate's words, above its figures: how the map is read. The time to the shell's next husk is named only where wax is shown (#346). */
export const mapWords = (wax: boolean): readonly string[] => [
  'The map draws the hive and the hollow it attempts, cell by cell. Hue means side: warm colours are the hive’s, the one cold hue is the hollow’s.',
  `Nothing is written over a cell except a number, and only ${wax ? 'three' : 'two'} are: the time left in a cell that is falling${wax ? ', ' : ', and '}the soldiers striking across an edge against its places${wax ? ', and the time to the hollow’s next husk' : ''}. Every other reading is a mark, drawn once in this book, on the page of the thing it marks.`,
  'Nothing on the map moves unless something is happening. Soldiers stand in a line at the edge they strike across and lean across it in a slow wave; a builder bobs where its work lands; a worker swells and settles as honey is made. In tending the hive is still, and so is the map. A cell taken turns honey from the edge it was struck across, and a cell lost drains to the hollow’s hue the same way.',
  'Pointing at a cell of the hollow’s draws an arrow across each edge striking it, heavier for more soldiers; pointing at a cell of the hive’s draws its arrows out.',
  'The map is walked with the arrow keys, and the hive tended without a pointer: ? lists the keys.',
];

/** Each shell's name in the game. */
const nameOf = (id: NamedShellId): string => shellById(id).name;

/** What each shell after the first does to bees (#598). */
const ENEMIES: Readonly<Record<Exclude<NamedShellId, 'propylaia'>, string>> = {
  lilith: 'The wax moth. Its young tunnel through comb and leave it in webs.',
  gamaliel: 'The bee louse. It rides on a bee and takes the food from its mouth.',
  samael: 'The death’s-head moth. It comes into a hive at night and drinks the honey.',
  'aarab-zaraq': 'The bee-eater. It takes bees out of the air and rubs the sting from them on a branch.',
  thagirion: 'The hive beetle. Its grubs foul the honey until the bees leave.',
  golachab: 'The beewolf. A wasp that carries bees off, one by one, to feed its young.',
  ghagsheblah: 'The honey badger. It breaks a nest open, whatever the stings.',
  choronzon: 'The spore. It sickens a bee from within, and is not seen to come.',
  satariel: 'The mite. It feeds on brood and bee, and brings sickness with it.',
  ghagiel: 'The bear. It takes the whole nest, comb and brood and honey.',
  thaumiel: 'The hornet. A few of them can empty a hive in hours.',
};

/** Choronzon's rule, the only shell rule (spec 08): in its Grimoire entry. */
const CHORONZON_RULE = 'Nosema scatters the beeline: while it is attempted none can be drawn, so the build alone must take its heart.';

/** A demon's own class, as its page ends: `It stands on Bulwark ground.` */
const standsOn = (kind: DemonKind): string => `It stands on ${capitalise(DEMON_CLASS[kind])} ground.`;

const STALLED = TUNING.frontWord.stalled / 60;

/** Every concept's entry, in plain, dry sentences in the glossary's terms. */
export const ENTRIES: Readonly<Record<Concept, Entry>> = {
  Opening: { title: 'How it works', body: ['A hive that grows while you work. Begin a focus session and go to your work: the bees take ground, make honey and fight the hollow beside them.', 'Between sessions the hive is still, and you decide what it does next. Step away for a breather and it works harder.'] },
  Heart: {
    title: 'Heart',
    body: ['The hive’s fixed starting cell, where its bees hatch. The hive grows outward from it into the hollow’s ground, one cell at a time. Deeper ground, further from the Heart, holds harder and pushes back harder.'],
  },
  Cell: {
    title: 'Cell',
    body: [`One hex of the map, the hive’s or the hollow’s. A cell the hive holds has a level, without end, which builders raise at no cost in honey. Each level strengthens whatever happens there by ${Math.round((TUNING.cells.gives - 1) * 100)}%: honey made on it, the strike of soldiers on it, wax laid on it. The Heart’s own cell strengthens every caste’s work by ${Math.round((TUNING.levers.own - 1) * 100)}% a level, the melissae’s by ${Math.round((TUNING.levers.planets.Moon!.heart - 1) * 100)}%. Ground the hollow takes back keeps half its levels.`],
  },
  Places: {
    title: 'Places',
    body: [`How many bees work in full at one spot: ${word(TUNING.places.workers)} workers and ${word(TUNING.places.builders)} builders on a cell, ${word(TUNING.places.soldiers)} soldiers at an edge. Each one past them crowds: it still works, at a quarter. Workers with no place left crowd the ${word(TUNING.crowd.richest)} richest cells, builders the cells they are raising, soldiers the first cell the aim ranks that they can beat.`],
  },
  Bee: {
    title: 'Bee',
    body: ['Bees act on their own during focus sessions and breathers: they take ground, fight and harvest. None is bought or placed. The brood grows by itself, a fraction at a time, faster the more ground the hive holds. On the map they are counted like change, the larger marks first, so a large hive draws no more of them than a small one.'],
  },
  Caste: {
    title: 'Caste',
    body: [
      'A kind of bee. Workers make honey on held ground, nurses quicken the hatching, builders raise the levels of cells, and soldiers strike the hollow along the front.',
      `Every bee hatches a worker. A building trains workers into its caste. Two in five bees stay workers: training waits rather than take the hive below that.`,
    ],
  },
  Order: {
    title: 'Order',
    body: ['A standing instruction you give the bees in tending, which they carry out through the next focus session or breather without asking you again: what is wanted of each caste, the training queue, the aim, and the builders’ priority. A swarm keeps them all, and clears only the beeline and the limit on unrest.'],
  },
  Aim: {
    title: 'Aim',
    body: [
      'The order that ranks which cells of the front the soldiers strike first. Wide strikes the shallowest ground. Deposits strikes toward the nearest rich deposit. Heart strikes toward the hollow’s heart. Beeline strikes the beeline’s cells in order.',
      'Soldiers fill the places of the first cells they can beat; those left over crowd the first cell they can beat together. Under a limit on unrest, they leave alone any cell whose taking raises it further.',
    ],
  },
  Beeline: {
    title: 'Beeline',
    body: [
      'A chain of the hollow’s cells drawn in tending, from the hive’s ground to a pennant. Beeline in the Inspector draws the shortest to a cell; a drag across the hollow’s cells draws an exact one. Soldiers take its cells in order; those who can’t reach the next strike wide.',
      'Drawing one sets the aim to it. When its last cell falls the aim goes back to what it was. A swarm clears it.',
    ],
  },
  Front: {
    title: 'Front',
    body: [
      `The line where the hive’s ground meets the hollow’s. Soldiers strike the hollow’s cells along it, wearing down their hold; a cell whose hold reaches 0 changes side. Each meeting of a held cell and one of the hollow’s is an edge, with places for ${word(TUNING.places.soldiers)} soldiers.`,
      'One word reads the front: Advancing, Pushed back, Holding or Stalled.',
    ],
  },
  Stall: {
    title: 'Stall',
    body: [`The front reads Stalled once no ground has changed hands for ${STALLED} minutes. A stall is never a loss: the ground the hive holds still makes honey, and the brood keeps growing, so the front moves again in time.`, 'While none of the hollow’s cells there is falling, the line over the map says the least that would move it: so many more soldiers or melissae, or the building to raise to have room for them.'],
  },
  Deposit: {
    title: 'Deposit',
    body: ['A cell richer than others: workers harvesting it make more honey. Its yield is ×4 or ×8, against ×1 for ordinary ground, rolled once when the hollow is laid out and never changed. A deposit held can be lost back to the hollow.'],
  },
  Honey: {
    title: 'Honey',
    body: ['The hive’s one currency. Workers make it on the ground the hive holds, each cell’s honey multiplied by its yield. It is made only during focus sessions and breathers, and spent on the levels of buildings, and on wax as it is laid.'],
  },
  Building: {
    title: 'Building',
    body: [
      'What a planet’s caste works from, one of each. In tending, honey raises it a level at once, without end: more room, faster training, and stronger work, as each level of its cell also gives.',
      'The buildings are the Heart’s own. They take none of the hive’s ground, and no husk reaches them.',
    ],
  },
  Training: {
    title: 'Training',
    body: [
      `How a worker becomes a nurse, a builder or a soldier: its building trains one at a time, during sessions and breathers, up to its room. The first takes ${TUNING.levers.train} seconds, each level of the building less.`,
      'All the room is wanted at first. Set a number on the caste’s row and no more are trained; lower it below those there are, and the rest are workers again at once.',
    ],
  },
  'Training queue': {
    title: 'Training queue',
    body: [
      'The next bees to train, first at the left. In tending, press a caste’s sign to add one at the end, and press one in the queue to take it out.',
      'The next workers free are theirs. Each bee trained leaves the queue, and once it is empty every caste with room is trained alike. One whose building has no room is passed over and keeps its place.',
    ],
  },
  Nursery: {
    title: 'Nursery',
    body: ['♀’s building. It trains nurses, who add to the hatching from the Heart.'],
  },
  Lodge: {
    title: 'Lodge',
    body: [
      '♃’s building. It trains builders, who raise the levels of the hive’s cells at no cost in honey. The hive has none without it.',
      `Builders raise the ${word(TUNING.builders.cells)} lowest cells held. Their priority, set under the Lodge’s row, says which kind comes first: a deposit, a cell of the front, or the Heart’s own counts ${word(TUNING.builders.ahead)} levels lower than it is.`,
    ],
  },
  Armoury: {
    title: 'Armoury',
    body: ['♂’s building. It trains soldiers, who strike the hollow’s cells across the front. The hive takes no ground without them.'],
  },
  Chandlery: {
    title: 'Chandlery',
    body: [
      '♄’s building. It trains chandlers, who lay wax on the hive’s cells of the front against the hollow’s surges. The hive lays none without it.',
      'Its row says the honey a second the wax takes. Want fewer chandlers and it takes less; want none and it takes nothing.',
      `All of them is ${word(TUNING.wax.all)} for each cell the hollow’s surges may strike, since past that they mostly wait at walls that stand.`,
    ],
  },
  Shrine: {
    title: 'Shrine',
    body: [
      '☽’s building. It trains melissae, who work magic from the Heart on any cell of the hollow’s up to two away, over gaps too. Magic wears a cell’s hold as strike does.',
      `They follow the aim, ${word(TUNING.places.melissae)} places to a cell, and the cells the hive touches come first. A deeper cell worn to nothing stays open: the hive takes it as soon as it touches it.`,
      `All of them is ${word(TUNING.magic.all)} for each cell of the hollow’s front.`,
    ],
  },
  'Dance floor': {
    title: 'Dance floor',
    body: [
      '☿’s building. It trains scouts, who bring pollen from the hollow’s pollen cells to the Heart.',
      `They fly to pollen cells within ${word(TUNING.pollen.reach)} cells of the hive’s ground, over gaps too, ${word(TUNING.places.scouts)} places to a cell, the richest first.`,
      `All of them is ${word(TUNING.places.scouts)} for each pollen cell in reach.`,
    ],
  },
  Pollen: {
    title: 'Pollen',
    body: [
      'It lies on some of the hollow’s cells, more on deeper ones and most off the straight road to its heart.',
      'Scouts bring it a little at a time, and a cell never runs out while the hollow holds it. Taking the cell wins a lump at once and ends that.',
      'It buys abilities. A swarm clears it.',
    ],
  },
  Ability: {
    title: 'Ability',
    body: [
      `At level ${TUNING.abilities.level} each building offers two abilities, always the same two. One of them may be taken for ${TUNING.abilities.price} pollen, for this hive, and is never swapped. The offer waits until it is taken.`,
      'The building’s symbol opens them: honey when one can be paid for, ink once taken.',
      'Once the hollow of a building’s own planet is freed, that building may have both. The Oak, at the crossroads, shows which.',
    ],
  },
  Comb: {
    title: 'Comb',
    body: [
      `A held deposit’s own build-up, not a building, from level 0 with no top. Raise it from the deposit’s card in tending by giving up workers: ${TUNING.comb.asks} for level 1, each level after ×${TUNING.comb.dearer} the last. No honey.`,
      `Each level makes the deposit give ×${TUNING.comb.honey} the honey. A lost cell keeps its comb; a swarm clears them all.`,
    ],
  },
  Work: {
    title: 'Work',
    body: [
      `One improvement on a cell the hive holds, any but the Heart. In tending, pick one up beside the map and click its cell; the builders build it in the session, before they raise any cell, and it costs no honey. The hive may have one for every ${word(TUNING.works.each)} levels raised of the Lodge, and one a cell.`,
      'A Work is lost with its cell. In tending a right click takes one down, as its card does.',
    ],
  },
  Hero: {
    title: 'Hero',
    body: [
      `Who leads the hive, chosen as it begins. One is met past the gate, and one in each of the next two hollows, with its first reliquary or as it is freed. Each always gives the hive one thing, and has two abilities. The renown of the hollows its hives free buys more.`,
      `Set one off in tending. It acts for the hive’s next minutes, and is ready again after ${TUNING.heroes.cooldown.cell} or ${TUNING.heroes.cooldown.other} minutes of focus. It costs nothing else.`,
    ],
  },
  Warrior: hero('warrior'),
  Architect: hero('architect'),
  Matriarch: hero('matriarch'),
  Nurse: {
    title: 'Nurse',
    body: [`The caste a nursery trains. Each adds ${+(TUNING.levers.planets.Venus!.each * 3600).toFixed(2)} bees an hour to the hatching, more with each level of the nursery. Nurses neither harvest nor strike.`],
  },
  'Free level': {
    title: 'Free level',
    body: [
      'A level a building has from practice, not honey: as many as its planet’s level, in every hive, once it has been raised to level 1. A building at 12 + 3 works as one at 15, and its next level is priced as the 13th.',
      'During a focus session given to that planet they count half again, in all but room.',
    ],
  },
  Wax: {
    title: 'Wax',
    body: [
      `What chandlers lay on the hive’s cells of the front, in walls, the least first. A wall is the wax one husk takes, and a cell holds ${word(TUNING.wax.walls)}. A cell just taken starts with ${word(TUNING.wax.taken)}.`,
      `Wax costs honey as it is laid, more with each step of the hollow’s unrest; with no honey none is laid. Each cell has places for ${word(TUNING.places.chandlers)} chandlers, who lay faster on a higher one.`,
    ],
  },
  Surge: {
    title: 'Surge',
    body: [
      'The hollow’s push back: husks sent together from its heart, each at a different cell of the front, the least wax first. The Heart and the cells beside it are never struck.',
      'The hollow’s unrest rises a step for each cell the hive comes nearer its heart than it began: thorns mark the line. Each step wakes a ring of dark ground round the heart and brings sooner, harder surges and dearer wax; every few bring one husk more.',
    ],
  },
  Husk: {
    title: 'Husk',
    body: [
      'A bee of the hollow’s. It flies to one cell of the front and strikes it once. Where a wall stands it takes the wall’s wax and dies. Where none does the cell is the hollow’s again at half its hold, its wax gone and half its levels lost.',
    ],
  },
  Shell: {
    title: 'Hollow',
    body: ['A hollow of the Oak where a hive has come apart: attention scattered and captured. Each past the first is held by an enemy of bees, and has its name. Nothing in it has a will. Its cells hold harder the deeper they lie, and its heart hardest of all. Taking the heart banishes what holds the hollow, and frees it.'],
  },
  Class: {
    title: 'Class',
    body: [
      'What of strike and magic a cell of the hollow’s turns away, drawn in its ground. The rest wears its hold.',
      `${(['stone', 'veiled', 'bulwark', 'shrouded', 'guarded'] as const).map((c) => `${capitalise(c)} ${turnsLine(c)}`).join('. ')}. Plain turns nothing. Past ${nameOf('lilith')}, a hollow’s heart is Guarded and a demon has its own: ${(['malphas', 'bael', 'buer'] as const).map((d) => `${capitalise(d)} ${capitalise(DEMON_CLASS[d])}`).join(', ')}.`,
    ],
  },
  Demon: {
    title: 'Demon',
    body: [
      'A cell with something of its own, on a site of the hollow’s formation, seen from the first tending. It acts while the hollow holds the cell, and ends when taken.',
      `Malphas holds ×${TUNING.demons.malphas} what the hollow’s other cells hold, and at the Gate ×${TUNING.played.propylaia!.holds.malphas}. Only the first soldier at each edge into Bael strikes in full. Buer makes the hollow’s cells beside it recover ×${TUNING.demons.buer} as fast; it does not mend itself.`,
      'Two of one kind never stack.',
    ],
  },
  // The shells' own demons, each on its page (spec 02, The shells' demons).
  Vepar: { title: 'Vepar', body: [`${nameOf('gamaliel')}’s demon. It sends a husk of its own with every surge, at the hive’s cell of the front nearest it, however far it stands; none where the surge strikes that cell already. ${standsOn('vepar')}`] },
  Amdusias: { title: 'Amdusias', body: [`${nameOf('samael')}’s demon. While it stands within ${TUNING.demons.rouses} of the hive’s ground, the hollow’s unrest is ${TUNING.demons.amdusias} steps higher. ${standsOn('amdusias')}`] },
  Valefor: { title: 'Valefor', body: [`${nameOf('aarab-zaraq')}’s demon. Asleep until the hive’s front comes within ${TUNING.demons.wakes} cells; awake, the held deposit nearest it gives ×${TUNING.demons.valefor} its honey. ${standsOn('valefor')}`] },
  Focalor: { title: 'Focalor', body: [`${nameOf('thagirion')}’s demon. The levels of the hive’s cells within ${TUNING.demons.near} of it count half. ${standsOn('focalor')}`] },
  Halphas: { title: 'Halphas', body: [`${nameOf('golachab')}’s demon. Asleep until the hive’s front comes within ${TUNING.demons.wakes} cells; awake, it sends husks of its own at the hive’s cell of the front nearest it, every ${TUNING.demons.halphas}× the hollow’s heart’s spell. They take what the heart’s husks take. ${standsOn('halphas')}`] },
  Raum: { title: 'Raum', body: [`${nameOf('ghagsheblah')}’s demon. Asleep until the hive’s front comes within ${TUNING.demons.wakes} cells; awake, the building the hive has raised highest works as if ${TUNING.demons.raum} levels lower, never below level 1. ${standsOn('raum')}`] },
  Vinea: { title: 'Vinea', body: [`${nameOf('satariel')}’s demon. The hive’s cells within ${TUNING.demons.near} of it hold ${TUNING.demons.vinea} wall fewer, never fewer than one. ${standsOn('vinea')}`] },
  // Propylaia's, from the first screen (spec 06, Propylaia, the threshold).
  Propylaia: { title: nameOf('propylaia'), body: ['The way in, and the first hollow a hive takes.'] },
  // Each later shell's entry, as it opens (Lilith's too, and that while attempted in a save from before Propylaia): its name and what it does to bees; Choronzon's names its rule (spec 08).
  ...byLaterShell((s) => ({ title: s.name, body: [ENEMIES[s.id as keyof typeof ENEMIES], ...(s.id === 'choronzon' ? [CHORONZON_RULE] : [])] })),
  // One entry for every shell past Thaumiel, from Shell 11's opening (spec 08, Numbered shells).
  'Numbered shells': {
    title: 'Numbered hollows',
    body: [
      'Past Vespa the ladder goes on without end. Each hollow beyond it is named by its place on the ladder, Hollow 11 first.',
      'Each holds harder and prices higher than the one before. Every second one is larger, until the ground reaches a size it keeps.',
    ],
  },
  'Royal jelly': {
    title: 'Royal jelly',
    body: ['What a hollow pays when its heart is taken, as its bounty. Honey serves one attempt; royal jelly is kept from one hollow to the next.'],
  },
  Bounty: {
    title: 'Bounty',
    body: [
      `The royal jelly a hollow pays the moment its heart is taken: ${Math.round(TUNING.bounty.base / TUNING.bounty.growth)} for the Gate, ${TUNING.bounty.base} for ${nameOf('lilith')}, and ×${TUNING.bounty.growth} for each hollow after it on the ladder. Freeing the same hollow again pays ×${TUNING.bounty.repeat} the one before; a level of the vow first kept there adds to it.`,
    ],
  },
  Reliquary: {
    title: 'Reliquary',
    body: [
      `A cell away from the road to a hollow’s heart, marked from the first tending: ${TUNING.reliquary.count[0]} in ${nameOf('lilith')}, ${TUNING.reliquary.count[1]} in each hollow after. Taking one pays royal jelly the first time any attempt takes it, and a large cache of honey on every attempt after. Each pays once an attempt.`,
    ],
  },
  Completion: {
    title: 'Completion',
    body: [
      'When a heart falls the hive stays and plays on: the hollow’s husks stop, and the hive goes on taking its cells. Taking every one is the hollow’s completion.',
      `A hollow’s first completion pays ×${TUNING.completion.jelly} its first bounty in royal jelly; a later one pays nothing.`,
    ],
  },
  'Second hive': {
    title: 'Second hive',
    body: [
      `A slot bought once for ${TUNING.second.price} royal jelly, among the Queen powers, holds a hive at rest beside the one that plays. At rest it makes nothing and nothing strikes it.`,
      'The two swap freely in tending. In a session the other takes over when a heart falls, or once every cell is taken, as chosen.',
      'Each has its own hollow, Hero, honey and buildings. Royal jelly, Queen powers, renown and acorns serve both.',
    ],
  },
  Crossroads: {
    title: 'Crossroads',
    body: [
      'Where a hive is planned: its icon stands over the map, left of the hives, and turns to honey once the hollow is freed. Beside it each hive is a cell, its Hero on one half and its hollow on the other, and opens its own map.',
      'Here you choose who leads the next hive and the vow it takes, and on the Oak the hollow it goes to. The Queen is here too.',
    ],
  },
  Swarm: {
    title: 'Swarm',
    body: [
      'The hive leaving its hollow for the marked hollow. Once any hollow is freed you may swarm in tending, at the foot of the crossroads, even from one not freed, which pays no bounty. The hive never leaves by itself.',
      'Honey, buildings, combs and ground are left behind. Royal jelly, habits and planet time go with the hive.',
    ],
  },
  Mark: {
    title: 'Mark',
    body: ['The hollow the next swarm goes to, set on the Oak at any time. Unless you mark another, it is the highest open hollow, so freeing one for the first time leads on to the hollow it opens. The foot of the crossroads says where the next hive goes, and who leads it.'],
  },
  Ladder: {
    title: 'Ladder',
    body: ['The order in which hollows open, drawn as the Oak, which the crossroads open. Each holds harder than the last. The Gate, the first, is open from the start; every other opens when the one before it is first freed, never on royal jelly; any already freed may be marked again.', 'The oak, Hesiod says, bears acorns at its top and bees in its middle.'],
  },
  'Queen power': {
    title: 'Queen power',
    body: [
      `A permanent gift to the hive, one a building, bought with royal jelly in any tending, from the Queen at the crossroads. Each level multiplies by ${TUNING.queen.gives} what that building’s bees do, at once and in every hive after; the swarm never clears it.`,
      `The first level costs ${TUNING.queen.price} royal jelly, and each after ×${TUNING.queen.growth} the last. A building’s power is offered once a hollow has let you raise it.`,
    ],
  },
  Vow: {
    title: 'Vow',
    body: [
      `A hardship taken at the crossroads in a hollow already freed, a level at a time, I to ${roman(VOW_LEVELS)}. The hollow holds as the one that many places up. Each level pays ×${TUNING.vows.pays} that hollow’s first bounty, once.`,
      `Each level adds a rule: ${VOW_RULES.map((rule) => vowRule(rule).replace(/^./, (c) => c.toLowerCase())).join('; ')} after ${TUNING.vows.returns / 60} minutes, unless every cell beside is held.`,
    ],
  },
  Achievement: {
    title: 'Achievement',
    body: [
      'A deed done once on the ladder, such as a hollow taken under a vow. Each multiplies one rate the hive already has by a little, for good. The foot of the Oak lists them all, and the return report names one as it is won.',
      'Nothing waits on one, and no swarm takes one away.',
    ],
  },
  'Focus session': {
    title: 'Focus session',
    body: [
      'A stretch of real work given to one of the seven planets, planned or untimed. While it runs the hive plays itself out; between sessions it is frozen, and you decide what it does next.',
      'Time while the game’s tab is hidden may be held until you say whether you were working.',
    ],
  },
  Breather: {
    title: 'Breather',
    body: [`A session of at least ${TUNING.banking.minCredited / 60} credited minutes banks one breather, a fifth as long, up to ${TUNING.banking.maxSeconds / 60} minutes. Take it and step away from the screen: the hive plays ×${TUNING.breather} as fast while it runs, every breather alike. It ends by itself. One is banked at a time; a newer one replaces it.`],
  },
  Habit: {
    title: 'Habit',
    body: ['A name for part of what you give a planet: writing, under ☿, say. A session may carry one, set before it or after it in the Almanac. A planet takes any number, and a habit moves to another planet at any time; the time already focused stays where it was.'],
  },
  'Planet level': {
    title: 'Planet level',
    body: [
      'A planet’s lifelong standing, earned by the focus sessions given to it; ☉’s by every session. Levels never fall: no swarm takes one away.',
      'Each level is a free level on the building of that planet’s lever, in every hive. Each planet’s level is under the map, and in Begin focus and the Almanac.',
    ],
  },
  Virtue: {
    title: 'Acorn',
    body: [
      `What the Oak gives the hive for a hollow freed, kept for good. ${nameOf('lilith')}’s has each new hive start with extra cells: one as it is freed, the second at ${regnumMilestone(2)} hours of focus in all, then one more at ${regnumMilestone(3)}, at ${regnumMilestone(4)} and on.`,
      `Each hollow past it lets one building have both of its abilities. The Oak, at the crossroads, shows each beside its hollow.`,
    ],
  },
};
