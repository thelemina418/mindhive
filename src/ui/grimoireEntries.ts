/**
 * The Grimoire's words (spec 03, Grimoire): every concept's entry, in plain,
 * dry sentences in the glossary's terms, and the words of the plate "The
 * map". The marks each page draws are `GrimoireMarks.tsx`'s.
 */
import { byLaterShell, grantName, isPropolis, PLANET_SYMBOL, PLANETS, SHARE_STEP, showsWalls, TOP_LEVEL, TUNING, type Concept, type GameState } from '../engine/engine';
import { OPENING } from './Opening';
import { levelList } from './format';

/** One entry's words: a title and its paragraphs, at most about 80 words in all. */
export interface Entry {
  readonly title: string;
  readonly body: readonly string[];
}

/** The plate "The map" (#307): the key to the map's marks, listed after the Opening and always there, like it. It is the UI's alone, so it carries no unseen dot. */
export const MAP_PLATE = 'The map';

/** A page the Grimoire opens: an entry, or the map's plate. */
export type Page = Concept | typeof MAP_PLATE;

/** The map plate's words, above its figures: how the map is read. The time to her next husk is named only where wax is shown (#346). */
export const mapWords = (wax: boolean): readonly string[] => [
  'The map draws the hive and the shell it attempts, cell by cell. Hue means side: warm colours are the hive’s, the shell’s own cold hue is hers.',
  `Nothing is written over a cell except a number, and only ${wax ? 'four' : 'three'} are: warmth on the hive’s cells of the front, the time left in a cell that is falling, ${wax ? '' : 'and '}the soldiers striking across an edge against how many may${wax ? ', and the time to her next husk' : ''}. Every other reading is a mark, drawn once in this book, on the page of the thing it marks.`,
  'Nothing on the map moves unless something is happening. Soldiers stand in a line at the edge they strike across and lean across it in a slow wave; a builder bobs where its work lands; a worker swells and settles as honey is made. In tending the hive is still, and so is the map. A cell taken turns honey from the edge it was struck across, and a cell lost drains to her hue the same way.',
  'Pointing at a cell of hers draws an arrow across each edge striking it, heavier for more soldiers; pointing at a cell of the hive’s draws its arrows out.',
];

const SOLDIERS = Math.round(TUNING.castes.soldiers * 100);
/** What a strength level adds of its kind's base, as a share: `5%`. */
const PER_LEVEL = `${Math.round(TUNING.strength.adds * 100)}%`;

/** Choronzon's rule, the only shell rule (spec 08): in her Grimoire entry. */
const CHORONZON_RULE = 'She scatters the rally marker: during her attempt it can’t be set and has no effect, so she falls to the build alone. The marker stays in the orders as you left it, and acts again on the next shell whose ground it is on.';

const STALLED = TUNING.frontWord.stalled / 60;

/** Every concept's entry, in plain, dry sentences in the glossary's terms. */
export const ENTRIES: Readonly<Record<Concept, Entry>> = {
  Opening: { title: 'The Opening', body: OPENING.map((lines) => lines.join(' ')) },
  Heart: {
    title: 'Heart',
    body: ['The hive’s fixed starting cell, where its bees hatch. The hive grows outward from it into the shell’s ground, one cell at a time. Deeper ground, further from the Heart, holds harder and pushes back harder.'],
  },
  Cell: {
    title: 'Cell',
    body: [`One hex of the map, the hive’s or the shell’s. A cell the hive holds has a level, 0 to ${TOP_LEVEL}, which builders build up at no cost in honey: a built-up cell passes on more warmth, has room for more workers and gives each of them more honey. Ground just taken is at level 0.`],
  },
  Warmth: {
    title: 'Warmth',
    body: ['What the Heart gives the hive’s ground: full at the Heart, and less across every held cell on the way out, less lost across a built-up one. A soldier strikes at the warmth of the cell it stands on. It is why the hive builds up the ground behind its front.'],
  },
  Bee: {
    title: 'Bee',
    body: ['Bees act on their own during focus sessions and breathers: they take ground, fight and harvest. None is bought or placed. The brood grows by itself, a fraction at a time, faster the more ground the hive holds. On the map they are counted like change: a mark for each one, ten and hundred of a caste at a post.'],
  },
  Caste: {
    title: 'Caste',
    body: [
      'A kind of bee: workers harvest held ground, builders build it up, soldiers strike the shell along the front, and nurses quicken the hatching in a nursery.',
      `A new bee joins the nurses or builders while either is short of what the orders want: a number, or all its room. Every other bee is a worker or soldier, by the soldiers’ share, ${SOLDIERS}% at first, kept every second. Tending moves bees to and from nurses and builders by hand.`,
    ],
  },
  Order: {
    title: 'Order',
    body: [
      'A standing instruction you give the bees in tending, which they carry out through the next focus session or breather without asking you again.',
      `The caste mix sets the share of soldiers, in steps of ${SHARE_STEP}%. The hive hatches toward it; bees already hatched keep their caste, so the mix moves as the brood grows.`,
    ],
  },
  Aim: {
    title: 'Aim',
    body: [
      'The order that ranks which cells of the front the soldiers strike first. Wide strikes the shallowest ground. Deposits strikes toward the nearest rich deposit. Heart strikes toward the shell’s heart. Rally strikes the front nearest the rally marker.',
      'It changes nothing else: the strike is shared as before, and the shell’s heart is always worth striking.',
    ],
  },
  'Rally marker': {
    title: 'Rally marker',
    body: [
      'One cell of hers you mark in tending, from the Inspector, or none, drawn as a pennant. Marking a cell sets the aim to rally: soldiers, and the champions with them, take the front nearest it first. Under any other aim it has no effect.',
      'Move it or clear it in tending; it stays where you left it until its cell is taken. With no marker the aim cannot be rally.',
    ],
  },
  Front: {
    title: 'Front',
    body: [
      'The line where the hive’s ground meets the shell’s. Soldiers strike the shell’s cells along it, wearing down their hold; a cell whose hold reaches 0 changes side. Each meeting of a held cell and one of hers is an edge, and the front has room for four soldiers across each.',
      'One word reads the front: Advancing, Pushed back, Holding or Stalled.',
    ],
  },
  Harry: {
    title: 'Harry',
    body: [`What soldiers do when the front has no room for them: together they slow the recovery of the cell the aim points at, each by ${percent(TUNING.strike.harry)}% and never by more than ${percent(TUNING.strike.harried)}%.`],
  },
  Stall: {
    title: 'Stall',
    body: [`The front reads Stalled once no ground has changed hands for ${STALLED} minutes. A stall is never a loss: the ground the hive holds still makes honey, and the brood keeps growing, so the front moves again in time.`],
  },
  Deposit: {
    title: 'Deposit',
    body: ['A cell richer than others: workers harvesting it make more honey. Its yield is ×4 or ×8, against ×1 for ordinary ground, rolled once when the shell is laid out and never changed. A deposit held can be lost back to the shell.'],
  },
  Honey: {
    title: 'Honey',
    body: ['The hive’s one currency. Workers make it on the ground the hive holds, each cell’s honey multiplied by its yield. It is made only during focus sessions and breathers, and spent on buildings and strength.'],
  },
  Building: {
    title: 'Building',
    body: [
      `A building on one cell gives the hive room or honey. It costs propolis, never honey, and takes its cell from the workers; past ${TUNING.copies.free} of a kind, each copy costs ${TUNING.copies.step} more. Ground lost to the shell turns it back into a site.`,
      `Most kinds have ${TUNING.nursery.levels} levels, built up when ordered under Build: level 2 takes ${TUNING.raising.work[0]} work and ${TUNING.raising.honey[0]} honey. Level 4 needs its cell at level ${TOP_LEVEL}; level 5, another kind at level ${TUNING.raising.beside} beside it.`,
    ],
  },
  Nursery: {
    title: 'Nursery',
    body: [`A building with room for ${TUNING.nursery.room} nurses a level. They nurse at its cell’s warmth, so it is worth most near the Heart. ${TUNING.nursery.propolis} propolis.`],
  },
  Lodge: {
    title: 'Lodge',
    body: [`A building with room for ${TUNING.lodge.room} more builders a level, beyond the hive’s own ${TUNING.builders.room}. They build at its cell’s warmth, the warmest places filled first. ${TUNING.lodge.propolis} propolis.`],
  },
  Armoury: {
    title: 'Armoury',
    body: [`A building with room for ${TUNING.armoury.room} champion a level. ${TUNING.armoury.propolis} propolis.`],
  },
  Comb: {
    title: 'Comb',
    body: [
      `A held deposit’s own build-up, not a building, from level 0 with no top. Raise it from the deposit’s card in tending by giving up workers: ${TUNING.comb.asks} for level 1, each level after ×${TUNING.comb.dearer} the last. No honey.`,
      `Level n makes the deposit’s workers make ×(1 + ${TUNING.comb.honey}n) the honey and gives its cell ${TUNING.comb.room}n more workers. A lost cell keeps its comb; a swarm clears them all.`,
    ],
  },
  Chandlery: {
    title: 'Chandlery',
    body: [`A building for wax, on a shell that sends husks. Every cell of the hive holds ${TUNING.chandlery.walls} more wall a level, wherever it stands, and a cell just taken starts with as many more. Its place never matters. ${TUNING.chandlery.propolis} propolis.`],
  },
  Nectary: {
    title: 'Nectary',
    body: [`A building for honey, granted by ♀’s level 2. Each held deposit beside it gives ×${TUNING.nectary.honey} honey, on top of its comb’s. A cell’s yield never changes. It stands between deposits, never on one, and is worth most beside the most. ${TUNING.nectary.propolis} propolis.`],
  },
  Nurse: {
    title: 'Nurse',
    body: [`A caste that quickens the hatching: each adds ${+(TUNING.nurse.hatch * 3600).toFixed(0)} bees an hour at the warmth of its place, before brood, Quickening and ♃’s blessing multiply it. Nurses neither harvest nor strike. The hive has room for them only in its nurseries.`],
  },
  Champion: {
    title: 'Champion',
    body: [
      `A soldier trained for honey while an armoury, or ♂ from its level 1, has room: the first costs ${TUNING.champions.price} honey, each next ×${TUNING.champions.growth}. Champions stand beside the first cell the aim points at, where the soldiers gain room for them.`,
      'In a session the hive trains one by itself whenever it can, unless you untick it under Front; in tending the Champions row’s button trains one. An armoury taken down returns the champions past its room to the soldiers.',
    ],
  },
  Placement: {
    title: 'Placement',
    body: ['Putting a building on a cell, in tending and nowhere else: choose a kind under Build, then click cells, or select a cell, then choose its kind. It needs its propolis free. On held ground it stands at once; on the shell’s ground it is a site. The Heart and the shell’s heart never take one. Moving a building or site is placement too, and free.'],
  },
  Site: {
    title: 'Site',
    body: ['A building placed on the shell’s ground. The map draws it in outline only. It holds its propolis and waits for its ground. The map is the hive’s plan; there is no list.'],
  },
  Deployment: {
    title: 'Deployment',
    body: ['The hive raising a site during a session or breather, without you, once its ground is held: one a second, the one nearest the Heart first. The building rises on its cell.'],
  },
  Propolis: {
    title: 'Propolis',
    body: [
      `What the hive’s buildings and sites may cost in all, counted in measures: ${TUNING.propolis}, and one more for each measure bought with honey beside it. Each measure bought costs more than the last, and lasts until the swarm. A building taken down frees its propolis.`,
      'A planet’s level grants propolis too, at set levels. It joins the same budget, and the swarm keeps it: a planet’s level is never lost.',
    ],
  },
  Strength: {
    title: 'Strength',
    body: [
      `What honey buys the hive in tending, one level, five, or all the honey covers, of one kind at a time. Each level of a kind adds ${PER_LEVEL} of its base effect, and each costs more than the last: ${TUNING.strength.first[0]} honey for a kind’s first on Propylaia, ${TUNING.strength.first[1]} on Lilith, each next ×${TUNING.strength.growth} the one before. A level acts from the next second played.`,
      'Nothing is sold back. A swarm clears it.',
    ],
  },
  Foragers: {
    title: 'Foragers',
    body: [`A kind of strength. Each level adds ${PER_LEVEL} to the honey every worker makes, so the ledger’s honey a second rises. Its row reads one worker’s, on plain ground.`],
  },
  Craft: {
    title: 'Craft',
    body: [`A kind of strength. Each level adds ${PER_LEVEL} to every builder’s work, so the cells the builders build up reach their next level sooner. Its row reads one builder’s, at full warmth.`],
  },
  Brood: {
    title: 'Brood',
    body: [
      'The hive’s bees as a count that grows by itself, a fraction at a time, faster the more ground the hive holds. Each bee hatches to the caste mix. The hatching a minute stands beside the bee count at the top.',
      `Brood is also a kind of strength. Each level adds ${PER_LEVEL} to the hatching, the nurses’ part with it, so more bees come out on the map. Its row reads one nurse’s part, at full warmth.`,
    ],
  },
  Stingers: {
    title: 'Stingers',
    body: [`A kind of strength. Each level adds ${PER_LEVEL} to every soldier’s strike, so the cells the soldiers strike fall sooner. Its row reads one soldier’s, at full warmth.`],
  },
  'Wax processing': {
    title: 'Wax processing',
    body: [`A kind of strength, on a shell that sends husks. Each level adds ${PER_LEVEL} to the wax every worker lays, so the walls fill sooner after a husk. Its row reads one worker’s, at full warmth.`],
  },
  Wax: {
    title: 'Wax',
    body: [
      `Walls the hive’s cells of the front stand in against her husks: ${TUNING.wax.wall} wax each, ${TUNING.wax.walls} to a cell, one more for each chandlery level. Wax stays as the front moves.`,
      `Workers lay it before any makes honey, ${TUNING.wax.layers} to a cell, at its warmth. A wall needs a scaffold, raised for honey by itself once a cell’s walls are full, as many as you keep: dearer above the first, past Lilith, far dearer as her alarm rises.`,
    ],
  },
  Husk: {
    title: 'Husk',
    body: [
      'Her push back: a husk from her heart strikes the hive’s cell of the front with least wax. Enough wax, and the cell loses what it takes. Too little, and the cell is hers again at half its hold; a building there stands down to a site until retaken. The Heart is never struck.',
      'Her alarm rises a step for each cell the hive comes nearer her heart than it began, sending husks sooner and harder.',
    ],
  },
  Shell: {
    title: 'Shell',
    body: ['A rival hive the hive attacks, each named for a qliphah. Its cells hold harder the deeper they lie, and its heart hardest of all. Taking its heart defeats it.'],
  },
  Demon: {
    title: 'Demon',
    body: [
      'A cell of a shell’s with something of its own, on a site of her formation, seen from the first tending. It acts while the cell is hers: taking it ends it.',
      `Malphas holds ×${TUNING.demons.malphas} what her other cells hold. Bael lets ${TUNING.demons.bael} soldiers strike across each edge into it, and a champion adds none. Buer makes her cells beside it recover ×${TUNING.demons.buer} as fast; it does not mend itself.`,
      'Two of one kind never stack.',
    ],
  },
  // The shells' own demons, each on its page (spec 02, The shells' demons).
  Vepar: { title: 'Vepar', body: ['Gamaliel’s demon. In a breather it sends husks of its own, as her heart does, at the hive’s cell of the front nearest it, however far it stands. Asleep outside one.'] },
  Amdusias: { title: 'Amdusias', body: [`Samael’s demon. Each cell of hers the hive takes within ${TUNING.demons.near} of it raises her alarm ${TUNING.demons.amdusias} step more, for as long as it stands.`] },
  Valefor: { title: 'Valefor', body: [`A’arab Zaraq’s demon. Asleep until the hive’s front comes within ${TUNING.demons.wakes} cells; awake, the held deposit nearest it gives ×${TUNING.demons.valefor} its honey.`] },
  Focalor: { title: 'Focalor', body: [`Thagirion’s demon. The hive’s cells within ${TUNING.demons.near} of it lose warmth ×${TUNING.demons.focalor} as fast.`] },
  Halphas: { title: 'Halphas', body: [`Golachab’s demon. Asleep until the hive’s front comes within ${TUNING.demons.wakes} cells; awake, it sends husks of its own at the hive’s cell of the front nearest it, every ${TUNING.demons.halphas}× her heart’s spell. They take what hers take.`] },
  Raum: { title: 'Raum', body: [`Gha’agsheblah’s demon. Asleep until the hive’s front comes within ${TUNING.demons.wakes} cells; awake, the hive’s building nearest it counts ${TUNING.demons.raum} level lower, idle at level 0.`] },
  Vinea: { title: 'Vinea', body: [`Satariel’s demon. The hive’s cells within ${TUNING.demons.near} of it hold ${TUNING.demons.vinea} wall fewer, never fewer than one.`] },
  // Propylaia's, from the first screen (spec 06, Propylaia, the threshold).
  Propylaia: { title: 'Propylaia', body: ['Averse to no sphere'] },
  // Each later shell's entry, as it opens (Lilith's too, and hers while attempted in a save from before Propylaia): its name and the sphere it is averse to; Choronzon's names her rule (spec 08).
  ...byLaterShell((s) => ({ title: s.name, body: [`Averse to ${s.averse}`, ...(s.name === 'Choronzon' ? [CHORONZON_RULE] : [])] })),
  // One entry for every shell past Thaumiel, from Shell 11's opening (spec 08, Numbered shells).
  'Numbered shells': {
    title: 'Numbered shells',
    body: [
      'Past Thaumiel the ladder goes on without end. Each shell beyond her is named by its place on the ladder, Shell 11 first, and is averse to no sphere.',
      'Each holds harder and prices higher than the one before. Every second one is larger, until the ground reaches a size it keeps.',
    ],
  },
  'Royal jelly': {
    title: 'Royal jelly',
    body: ['What a shell pays when its heart is taken, as its bounty. Honey serves one attempt; royal jelly is kept from one shell to the next.'],
  },
  Bounty: {
    title: 'Bounty',
    body: [
      `The royal jelly a shell pays the moment its heart is taken: ${Math.round(TUNING.bounty.base / TUNING.bounty.growth)} for Propylaia, ${TUNING.bounty.base} for Lilith, and ×${TUNING.bounty.growth} for each shell after her on the ladder. Each later defeat of the same shell pays ×${TUNING.bounty.repeat} the one before.`,
    ],
  },
  Reliquary: {
    title: 'Reliquary',
    body: [
      `A cell of a shell's, away from the road to her heart, marked from the first tending: ${TUNING.reliquary.count[0]} on Lilith, ${TUNING.reliquary.count[1]} on each shell after. Taking one pays royal jelly the first time any attempt takes it, and a large cache of honey on every attempt after. Each pays once an attempt.`,
    ],
  },
  Completion: {
    title: 'Completion',
    body: [
      'With no shell scouted when her heart falls, the hive stays and plays on: her husks stop, and the hive goes on taking her cells. Taking every one is her completion.',
      `A shell's first completion pays ×${TUNING.completion.jelly} her first bounty in royal jelly; a later one pays nothing.`,
    ],
  },
  Swarm: {
    title: 'Swarm',
    body: [
      'The hive leaving its shell for the scouted shell. When a heart falls with a shell scouted, it swarms by itself at that moment, mid-session if need be. Once any shell has fallen you may swarm by hand in tending, even from one still standing, which pays no bounty.',
      'Honey, strength, buildings, combs, sites and ground are left behind. Royal jelly, habits and planet time go with the hive, and its kit stands beside the Heart on arrival.',
    ],
  },
  Scout: {
    title: 'Scout',
    body: ['The shell the next swarm goes to, set on the Tree in any tending. Unless you scout another or none, it is the highest open shell, so a first defeat leads on to the shell it opens. With none scouted the hive stays when a heart falls. The Swarm line at the foot of the panel always says where it goes.'],
  },
  Kit: {
    title: 'Kit',
    body: ['The buildings the next attempt brings, set on the Tree in order and paid from the propolis an attempt starts with, the base and the planets’. On arrival each stands at once on a free held cell beside the Heart, nearest first; any those cells can’t take are marked as sites on the next ring. It carries from one attempt to the next until changed.'],
  },
  Ladder: {
    title: 'Ladder',
    body: ['The order in which shells open, drawn on the Tree as the Tree of Life, each shell on the sphere she is averse to. Each holds harder than the last. Propylaia, the first, is open from the start; every other shell opens on the first fall of the one before it, never on royal jelly; any shell already defeated may be scouted again.'],
  },
  'Queen power': {
    title: 'Queen power',
    body: [
      'Permanent hive-wide strength, bought with royal jelly in any tending on the Tree. Each level costs more than the last; the swarm never clears it.',
      'Quickening speeds the hatching, with the brood’s strength, at once. Fecund starts the brood larger and Viaticum starts the attempt with honey, from the next attempt. Temenos, one level, brings the kit at level 2. The first level of each of the first three costs the same.',
    ],
  },
  Vow: {
    title: 'Vow',
    body: [
      `A hardship you bind the next attempt to, taken on the Tree once two shells have fallen, at a level from I to III. Each level multiplies the bounty, a reliquary's jelly and a completion's ×${TUNING.vows.bounty}, across every vow. A level opens once a shell falls under the one below.`,
      `Each level is one more step: Adamant, the shell’s ground recovers ×${TUNING.vows.recovery}; Vigil, her alarm starts ${TUNING.vows.alarm} steps higher; Ascesis, the brood ×${TUNING.vows.brood}.`,
    ],
  },
  Achievement: {
    title: 'Achievement',
    body: [
      'A deed done once on the ladder, such as a shell taken under a vow. Each multiplies one rate the hive already has by a little, for good. The Tree lists those held, and the return report names one as it is won.',
      'Nothing waits on one, and no swarm takes one away.',
    ],
  },
  'Focus session': {
    title: 'Focus session',
    body: [
      'A stretch of real work on one habit, or on none, planned or untimed. While it runs the hive plays itself out; between sessions it is frozen, and you decide what it does next.',
      'Time while the game’s tab is hidden may be held until you say whether you were working.',
    ],
  },
  Breather: {
    title: 'Breather',
    body: [`A session of at least ${TUNING.banking.minCredited / 60} credited minutes banks one breather. Take it and step away from the screen: the hive plays ×${TUNING.breather} as fast while it runs, every breather alike, and ☽’s blessing slows her husks in it. It ends by itself. One is banked at a time; a newer one replaces it.`],
  },
  Habit: {
    title: 'Habit',
    body: ['A real-world practice: a name and one planet. Each planet holds at most one habit. Its sessions’ minutes count toward that planet’s time, and every session’s toward ☉’s. Archive a habit to set it aside; its history stays.'],
  },
  'Planet level': {
    title: 'Planet level',
    body: [
      'A planet’s lifelong standing, earned by credited focus on its habit; ☉’s by every session. Levels never fall: no swarm, re-attunement or archive takes one away.',
      `At set levels a planet grants the hive something for good: ${optionLevels()}; ${propolisLevels()}. Click a planet for its hours and grants.`,
    ],
  },
  Blessing: {
    title: 'Blessing',
    body: [
      `Each planet blesses the hive, always: one rate, ${percent(TUNING.blessings.Sun)}% a level of ☉’s and ${percent(TUNING.blessings.Moon)}% a level of any other planet’s, half again in its own habit’s session. Nothing is chosen or spent.`,
      blessingRates(true),
    ],
  },
  Virtue: {
    title: 'Virtue',
    body: [
      `A shell’s first defeat redeems her sphere, and the sphere grants its virtue for good: Regnum for Lilith, Somnium for Gamaliel and on up the Tree. Its first rank comes with the defeat; time on the sphere’s planet deepens it a rank every ${TUNING.virtues.every} levels, hours from before the defeat counted. Each rank is one more of something. Nothing takes one away. The Tree reads each on its sphere; Somnium’s blessings are picked on a planet’s card.`,
    ],
  },
  Talisman: {
    title: 'Talisman',
    body: [
      `A planet’s mark on a held cell, placed in tending: its first point at level ${TUNING.talismans.first}, one more every ${TUNING.talismans.every} levels. A 1-point one acts on its cell and those beside it, ${TUNING.talismans.step}× its planet’s step, and they stack. Two points buy a rule there; three, one a planet, a landmark. Arm one in the planet row or its card, then click a cell. A husk taking the cell, or the swarm, sends it back.`,
    ],
  },
};

/** The Blessing entry's rates, ♄'s wax among them only where `wax` is shown (#346: nothing of wax on a shell whose heart sends no husks). */
function blessingRates(wax: boolean): string {
  return `Warmth (☉): less lost a cell. ${wax ? 'Breathers (☽): her husks slower in one. Alarm (☿): more cells a step. ' : ''}Deposits (♀): the honey made on them. Strike (♂): each soldier’s. Hatching (♃): the brood’s growth.${wax ? ' Wax (♄): each worker’s laying.' : ''}`;
}

/** `concept`'s entry as `state` shows it: the Blessing's without ♄'s wax where nothing of wax is shown. */
export const entryOn = (state: GameState, concept: Concept): Entry =>
  concept === 'Blessing' && !showsWalls(state) ? { ...ENTRIES.Blessing, body: [ENTRIES.Blessing.body[0]!, blessingRates(false)] } : ENTRIES[concept];

/** A step as whole percent: 0.05 is 5. */
function percent(step: number): number {
  return Math.round(step * 100);
}

/** The kinds and the champions' room granted, each with its planet and level, in the table's order: `room for a champion at ♂ level 1, the nectary at ♀ level 2`. */
function optionLevels(): string {
  return TUNING.options.flatMap((o) => (isPropolis(o.grant) ? [] : [`${o.grant.type === 'kind' ? 'the ' : ''}${grantName(o.grant)} at ${PLANET_SYMBOL[o.planet]} level ${o.level}`])).join(', ');
}

/** The levels that grant propolis, planet by planet in Tree order: `propolis, ♄ at level 5, ☉ at levels 3, 6 and 8`. */
function propolisLevels(): string {
  const planets = PLANETS.map((p) => ({ p, levels: TUNING.options.filter((o) => o.planet === p && isPropolis(o.grant)).map((o) => o.level) })).filter((x) => x.levels.length > 0);
  return ['propolis', ...planets.map(({ p, levels }) => `${PLANET_SYMBOL[p]} at ${levelList(levels)}`)].join(', ');
}
