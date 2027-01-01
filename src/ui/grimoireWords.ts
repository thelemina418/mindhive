/**
 * The Grimoire's words (spec 03, Grimoire; #677): each page a sentence on what
 * it is about, what its drawing shows, and what to do about it, in plain
 * words; the exact figures are apart, folded away until asked for. What isn't
 * met yet isn't named. A word between `**` is set heavy, one between `*` in
 * italics (`Rich`). The hollows' own page is `hollowWords.ts`'s.
 */
import {
  buildingsHere, DEMON_CLASS, demonsOf, heroesWon, metMagic, opens, regnumMilestone, roman, shellAt, shellOf, showsVows, showsWalls, TUNING, VOW_LEVELS, VOW_RULES,
  type BuildingKind, type CellClass, type Concept, type DemonKind, type GameState, type HeroId,
} from '../engine/engine';
import { blocksLine } from './classWords';
import { HERO_NAMES, PASSIVE_LINES } from './heroWords';
import { vowRule } from './vowWords';
import { capitalise, word } from './words';

/** One page's words. */
export interface PageWords {
  /** What it is about, in a sentence. */
  readonly lede: string;
  /** What each part of its drawing is, in the order the drawing has them. */
  readonly key: readonly string[];
  /** What to do about it. */
  readonly todo: string;
  /** The exact figures, a line each. */
  readonly numbers: readonly string[];
}

/** Every page but the hollows'. */
export type WordedPage = Exclude<Concept, 'The hollows'>;

const T = TUNING;
const pc = (x: number): number => Math.round((x - 1) * 100);

/** The classes of ground worth telling apart, in the order the page draws them. */
export const TOLD_CLASSES: readonly CellClass[] = ['veiled', 'stone', 'shrouded', 'bulwark', 'guarded'];

const CLASS_LINES: Readonly<Record<CellClass, string>> = {
  plain: 'stops nothing.',
  veiled: 'stops soldiers. Send melissae.',
  stone: 'stops magic. Send soldiers.',
  shrouded: 'stops soldiers almost wholly, and some magic.',
  bulwark: 'stops magic almost wholly, and some of the soldiers’ strike.',
  guarded: 'stops half of each. A hollow’s heart is guarded.',
};

const DEMON_LINES: Readonly<Record<DemonKind, string>> = {
  malphas: 'holds harder than any cell round it.',
  bael: 'lets one soldier a side strike in full, and no more.',
  buer: 'mends the cells beside it.',
  vepar: 'sends a husk of its own whenever the heart does.',
  amdusias: 'raises unrest while your ground is near.',
  valefor: 'wakes as you come close, and takes honey from your nearest deposit.',
  focalor: 'halves the levels of your cells near it.',
  halphas: 'wakes as you come close, and sends husks at you.',
  raum: 'wakes as you come close, and weakens your highest building.',
  vinea: 'leaves your cells near it room for less wax.',
};

/** The demons that stand on the hollow `state` attempts, each once. */
export const demonsHere = (state: GameState): readonly DemonKind[] => {
  const here = new Set(Object.values(demonsOf(shellOf(state))));
  return (Object.keys(DEMON_LINES) as DemonKind[]).filter((kind) => here.has(kind));
};

const DEMON_NUMBERS: Readonly<Record<DemonKind, (s: GameState) => string>> = {
  malphas: (s) => `Malphas holds ×${s.ladder.shell === 'propylaia' ? T.played.propylaia!.holds.malphas : T.demons.malphas} what another cell there would.`,
  bael: () => `Past the first soldier at each side of Bael, the rest strike at ${pcOf(T.crowd.does)}.`,
  buer: () => `Cells beside Buer recover ×${T.demons.buer} as fast. Buer doesn’t mend itself.`,
  vepar: () => 'Vepar’s husk goes for the nearest cell of your front, and not where the surge strikes already.',
  amdusias: () => `Within ${word(T.demons.rouses)} cells of your ground, Amdusias adds ${word(T.demons.amdusias)} steps of unrest.`,
  valefor: () => `Within ${word(T.demons.wakes)} cells of your front Valefor wakes, and the deposit gives ×${T.demons.valefor} its honey.`,
  focalor: () => `Focalor reaches ${word(T.demons.near)} cells.`,
  halphas: () => `Within ${word(T.demons.wakes)} cells of your front Halphas wakes. Its husks come every ×${T.demons.halphas} the time the heart’s do.`,
  raum: () => `Within ${word(T.demons.wakes)} cells of your front Raum wakes, and the building works as if ${word(T.demons.raum)} levels lower, never below level 1.`,
  vinea: () => `Vinea reaches ${word(T.demons.near)} cells, and takes ${word(T.demons.vinea)} wall from each, never the last.`,
};

const pcOf = (share: number): string => (share === 0.25 ? 'a quarter' : `${Math.round(share * 100)}%`);

/** The castes, by the building that trains each, in the order the page draws them. */
const CASTE_LINES: Readonly<Record<BuildingKind, string>> = {
  heart: '**Workers** make honey on the ground you hold.',
  nursery: '**Nurses**, from the **Nursery**, bring bees on faster.',
  lodge: '**Builders**, from the **Lodge**, raise the levels of your cells.',
  armoury: '**Soldiers**, from the **Armoury**, strike the hollow where it meets you.',
  chandlery: '**Chandlers**, from the **Chandlery**, lay wax.',
  shrine: '**Melissae**, from the **Shrine**, wear cells down with magic from two cells away.',
  'dance floor': '**Scouts**, from the **Dance floor**, bring pollen home.',
};

/** The buildings whose bees `state` has met, in the page's order. */
export const castesMet = (state: GameState): readonly BuildingKind[] => (Object.keys(CASTE_LINES) as BuildingKind[]).filter((k) => buildingsHere(state).includes(k));

/** The Heroes met, whom the Heroes' page draws. */
export const heroesMet = (state: GameState): readonly HeroId[] => heroesWon(state);

const WORDS: Readonly<Record<WordedPage, (state: GameState) => PageWords>> = {
  'How it plays': () => ({
    lede: 'The hive grows while you work, and waits while you don’t.',
    key: [
      '**You focus.** Press **Begin focus** and go to your work. The bees take ground, make honey and fight the hollow by themselves.',
      '**You tend.** Between sessions nothing moves. Spend the honey and say what you want next, in your own time.',
      '**The heart falls.** Each session brings the hive nearer the hollow’s heart. Take it, and the hollow is freed.',
    ],
    todo: 'After a good session, press the **cup** and step away from the screen. The hive works faster until the breather ends.',
    numbers: [
      `A session of ${T.banking.minCredited / 60} minutes or more earns one breather, a fifth as long, up to ${T.banking.maxSeconds / 60} minutes. One is kept at a time.`,
      `In a breather the hive plays ×${T.breather} as fast.`,
      'Time while the game’s tab is out of sight may be held until you say whether you were working.',
    ],
  }),
  'The map': () => ({
    lede: 'Honey is yours. The cold colour is the hollow’s.',
    key: [
      '**Your Heart**, where the bees hatch.',
      '**Your ground.** The marks at a cell’s foot count its level.',
      '**The hollow’s ground.** The darker it is, the harder it holds.',
      '**The hollow’s heart**, which holds hardest of all.',
      '**A cell under attack.** The line round it is the hold it has left, and the number is the time until it falls.',
      '**A deposit.** Filled corners are richer ground.',
    ],
    todo: 'Point at a cell to read it under the map, and press it to keep it there. The arrow keys walk the map, and **?** lists the other keys.',
    numbers: [
      `Each level of a cell adds ${pc(T.cells.gives)}% to whatever is done there. Builders raise them, and it costs no honey.`,
      'Three filled corners give ×4 the honey, and six give ×8.',
      `The front reads Stalled once no cell has changed hands for ${T.frontWord.stalled / 60} minutes. Nothing is lost by it.`,
      'A cell the hollow takes back keeps half its levels.',
    ],
  }),
  'Bees and buildings': (s) => ({
    lede: 'Every bee hatches a worker. Your buildings train them to be something else.',
    key: castesMet(s).map((k) => CASTE_LINES[k]),
    todo: 'Raise the building whose bees you want more of: it makes room for more, and each does more. To set how many you want, press their **count** beside its name.',
    numbers: [
      `A cell has places for ${word(T.places.workers)} workers and ${word(T.places.builders)} builders, and an edge for ${word(T.places.soldiers)} soldiers. A bee past them does a quarter as much.`,
      'Two bees in five always stay workers.',
      `The first bee a building trains takes ${T.levers.train} seconds, and each level makes that less.`,
      `A nurse adds ${+(T.levers.planets.Venus!.each * 3600).toFixed(2)} bees an hour, and more with each level of the Nursery.`,
      `Raising the Heart’s own cell strengthens every caste’s work by ${pc(T.levers.own)}% a level.`,
      'Your buildings stand in the Heart. They take no ground, and nothing strikes them.',
    ],
  }),
  Orders: (s) => ({
    lede: 'You say what the bees should go for. They see to the rest.',
    key: [
      '**Wide** takes the ground nearest home first.',
      '**Deposits** makes for the nearest rich cell.',
      '**Heart** goes straight for the hollow’s heart.',
      '**Beeline** follows a line that you draw.',
    ],
    todo: 'Leave it on **Wide** until there’s something you want. Then drag across the hollow’s cells to it, and the soldiers follow your line.',
    numbers: [
      'Press a caste’s sign in the panel to have one trained next. When none is waiting, every caste with room is trained alike.',
      `Builders raise your ${word(T.builders.cells)} lowest cells. The kind you put first counts ${word(T.builders.ahead)} levels lower than it is.`,
      'Soldiers go to the first cell they can beat. Those left over crowd it.',
      'A swarm keeps every order but the beeline and the limit on unrest.',
      ...(opens(s, 'choronzon') ? ['In Nosema no beeline can be drawn.'] : []),
    ],
  }),
  'Wax and unrest': (s) => ({
    lede: 'The hollow strikes back. Wax is what stops it.',
    key: [
      '**Its heart** sends husks at your front, a few at a time.',
      '**A husk** strikes one cell, wherever the wax is thinnest.',
      '**A wall of wax** stops one husk, and is used up.',
      '**No wall**, and the hollow takes the cell back.',
      '**Thorns** mark the line. Take a cell past them and unrest rises: more husks, sooner.',
    ],
    todo: 'Raise the **Chandlery**. Its chandlers lay wax by themselves, for a little honey. If the husks come faster than the wax, press **Stop at thorns**.',
    numbers: [
      `A cell holds ${word(T.wax.walls)} walls. One just taken starts with ${s.vow > 0 ? 'one, or none under some vows' : word(T.wax.taken)}.`,
      `A cell has places for ${word(T.places.chandlers)} chandlers, and they lay faster on a higher one. All of them is ${word(T.wax.all)} for each cell that may be struck.`,
      'Wax takes honey as it is laid, and more with each step of unrest. With no honey, none is laid.',
      'Each step of unrest wakes a ring of dark ground round the hollow’s heart. Husks come sooner and strike harder, and every few steps one more comes.',
      'The Heart and the cells beside it are never struck.',
      'A cell taken back is the hollow’s at half its hold, and loses half its levels.',
    ],
  }),
  'Ground and demons': (s) => {
    const magic = metMagic(s);
    const demons = demonsHere(s);
    return {
      lede: magic ? 'Some ground stops soldiers, some stops magic, and a few cells hold a demon.' : 'A few of the hollow’s cells hold a demon. Take the cell, and the demon goes.',
      key: [...(magic ? TOLD_CLASSES.map((c) => `**${capitalise(c)}** ${CLASS_LINES[c]}`) : []), ...demons.map((d) => `**${capitalise(d)}** ${DEMON_LINES[d]}`)],
      todo: magic
        ? 'Read a cell under the map before you send for it: its card says what it stops. Raise the **Armoury** and the **Shrine** together, and one can open what the other can’t.'
        : 'Go round them early on, or straight for them once you have the soldiers. A demon does nothing once its cell is yours.',
      numbers: [
        ...(magic ? TOLD_CLASSES.map((c) => `${capitalise(c)} ${blocksLine(c)}.`) : []),
        ...(magic
          ? [`Melissae reach two cells past your ground, over gaps too, ${word(T.places.melissae)} to a cell. A far cell worn to nothing stays open until you touch it.`, `All the melissae is ${word(T.magic.all)} for each cell of the hollow’s front.`]
          : []),
        ...demons.map((d) => DEMON_NUMBERS[d](s)),
        ...(magic && demons.length > 0 ? [`Of the ground they stand on: ${demons.map((d) => `${capitalise(d)}, ${DEMON_CLASS[d]}`).join('; ')}.`] : []),
        'Two demons of a kind do no more than one.',
      ],
    };
  },
  'Pollen and research': () => ({
    lede: 'Scouts fetch pollen, and study with it.',
    key: [
      '**Pollen** lies on some of the hollow’s cells, out of reach at first.',
      '**In reach**, the flower turns pale.',
      '**Scouts** bring a little at a time. Take the cell, and you win some at once.',
      '**A building’s symbol** fills with honey when it has something new to study.',
    ],
    todo: 'Raise the **Dance floor**, and take ground toward the flowers. Press **Research** over the Buildings and queue what you want. Your scouts share themselves out between fetching and studying.',
    numbers: [
      `Scouts fly to pollen within ${word(T.pollen.reach)} cells of your ground, over gaps too, ${word(T.places.scouts)} to a cell, the richest first.`,
      `A building offers its two abilities at level ${T.abilities.level}, and you may study one. A hive’s first takes ${T.abilities.price} pollen, and each after ×${T.abilities.dearer} the last.`,
      `After it, each building has one thing more to study, as often as you like: ${Math.round((T.research.gives - 1) * 100)}% better work each time, for ×${T.research.dearer} the pollen.`,
      'Deeper cells hold more pollen. A cell never runs out, and gives a third as much once it’s yours.',
      `Once the hollow of a building’s own planet is freed, that building may have both, the second at level ${T.abilities.second}.`,
      'What is studied lasts for the life of this hive.',
    ],
  }),
  'Combs and Works': () => ({
    lede: 'Some of your ground can be made into more than ground.',
    key: [
      '**A deposit** gives more honey than other cells.',
      '**A comb** makes a deposit give more still. Its corners fill with ink as it rises.',
      '**A Work** improves the cell it’s built on.',
      '**A Work under way** is drawn in dashes until the builders finish.',
    ],
    todo: 'Raise a comb from the deposit’s row in the panel. It’s paid for in workers, not honey. For a Work, pick one up beside the map and press the cell.',
    numbers: [
      `A comb asks ${T.comb.asks} workers for level 1, and ×${T.comb.dearer} as many for each level after. Each level gives ×${T.comb.honey} the honey.`,
      'A cell lost keeps its comb, and loses its Work.',
      `You may have one Work for every ${word(T.works.each)} levels raised of the Lodge, and one to a cell. They cost no honey.`,
      'A swarm clears them all.',
    ],
  }),
  Heroes: (s) => ({
    lede: 'A Hero leads the hive, and gives it something no building can.',
    key: [...heroesMet(s).map((id) => `**The ${HERO_NAMES[id]}.** ${PASSIVE_LINES[id]}.`), '**Corners in ink** mark a cell where one of its abilities is at work.'],
    todo: 'Set an ability off in tending, just before you begin. It works through the next minutes of focus, and costs nothing but the wait until it’s ready again.',
    numbers: [
      `An ability is ready again after ${T.heroes.cooldown.cell} or ${T.heroes.cooldown.other} minutes of focus. Breathers don’t count.`,
      'Freeing a hollow earns renown for the Hero who led. It buys that Hero more abilities, upgrades and a third slot.',
      'You choose who leads as a hive begins.',
    ],
  }),
  'The crossroads': (s) => ({
    lede: 'Home, between one hollow and the next.',
    key: [
      '**The signpost** over the map brings you here.',
      '**A hive** is drawn as who leads it, and where it is.',
      '**The Oak** holds every hollow. Each one freed leaves an acorn, and every later hive has the good of it.',
      '**Royal jelly** is what a freed hollow pays. The Queen turns it into strength that lasts.',
    ],
    todo: 'Choose a Hero, mark the next hollow on **the Oak**, spend your jelly with the **Queen**, then press **Swarm**. Honey, buildings and ground stay behind. All the rest comes with you.',
    numbers: [
      `The Gate pays ${Math.round(T.bounty.base / T.bounty.growth)} royal jelly, Galleria ${T.bounty.base}, and each hollow after ×${T.bounty.growth} the last. Freed again, one pays ×${T.bounty.repeat} what it did.`,
      `Take every cell of a hollow and it pays ×${T.completion.jelly} its first bounty, once.`,
      'A reliquary, off the road to the heart, pays royal jelly the first time and honey after.',
      `A Queen power multiplies what one building’s bees do by ${T.queen.gives} a level. The first level costs ${T.queen.price} royal jelly, and each after ×${T.queen.growth} the last.`,
      `One more gives every new hive ×${T.queen.stores} the honey to begin with, a level, at the same prices.`,
      `Galleria’s acorn gives each new hive extra cells: the second at ${regnumMilestone(2)} hours of focus in all, then at ${regnumMilestone(3)}, at ${regnumMilestone(4)} and on. Each later one lets a building have both its abilities.`,
      ...(showsVows(s)
        ? [
            `A vow makes a hollow already freed harder, from I to ${roman(VOW_LEVELS)}. Each level pays ×${T.vows.pays} its first bounty, once.`,
            `Its levels add, in turn: ${VOW_RULES.map((rule) => vowRule(rule, !showsWalls(s)).replace(/^./, (c) => c.toLowerCase())).join('; ')}.`,
          ]
        : []),
      `A second hive’s place costs ${T.second.price} royal jelly. One plays while the other rests, and you may swap them in tending.`,
      'An achievement adds a little to one rate, for good. They’re listed at the foot of the Oak.',
      ...(opens(s, shellAt(11).id) ? ['Past Vespa the hollows go on by number, each harder than the last.'] : []),
    ],
  }),
  'Planets and habits': () => ({
    lede: 'Every session is given to a planet, and the planet keeps the time.',
    key: [
      '**A planet’s level** rises with the time you give it. ☉ gains from every session, whoever it’s for.',
      '**Its building** is that many levels stronger, in every hive, for good.',
      '**A habit** is your own name for something you do under a planet: writing, say, under ☿.',
    ],
    todo: 'Give each kind of work its own planet. If you’d like to see one thing’s time by itself, name it as a habit in the **Almanac**.',
    numbers: [
      'A building at 12 + 3 works as one at 15, and its next level is priced as the 13th.',
      'A building has its planet’s levels once it has been raised to level 1.',
      'In a session given to a planet, its levels count half again on its building, in all but room.',
      'Levels never fall, and no swarm takes one away.',
      'A habit can move to another planet at any time. The time already focused stays where it was.',
    ],
  }),
};

/** `page`'s words as `state` has met what they tell of. */
export const wordsOf = (page: WordedPage, state: GameState): PageWords => WORDS[page](state);
