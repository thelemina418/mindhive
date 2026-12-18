/**
 * The Grimoire (spec 03, Grimoire; recovered from the game as built's): the
 * entries that have appeared in play, by title, and the one opened, read in
 * place. Voluntary: no popups, no tours, one quiet dot on each unread entry
 * and on the view's button. The words name things; none teaches the Tree.
 */
import type { Signal } from '@preact/signals';
import { byLaterShell, grantName, grimoireEntries, isAllowance, PLANET_SYMBOL, PLANETS, SHARE_STEP, shellOf, showsWalls, TUNING, type Action, type Concept, type GameState } from '../engine/engine';
import { MapPlate } from './MapPlate';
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

/** The map plate's words, above its figures. */
const MAP_WORDS = ['Every mark the map draws. Warm colours are the hive’s; the shell’s own hue is hers. On the front, the line along each edge where the sides meet is as long as its cell’s hold, and the marks biting across it show how hard the other side strikes or pushes back. Among the bees, a mark stands for one, ten or a hundred of its caste.'];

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
  Push: {
    title: 'Push',
    body: [
      'The order that ranks which cells of the front the soldiers strike first. Wide strikes the shallowest ground. Deposits strikes toward the nearest rich deposit. Heart strikes toward the shell’s heart.',
      'It changes nothing else: the strike is shared as before, and the shell’s heart is always worth striking.',
    ],
  },
  'Rally marker': {
    title: 'Rally marker',
    body: [
      'One cell of the map you mark in tending, from the Inspector, or none. Soldiers favour the cells of the front near it, the nearer the more, on top of the push. It steers soldiers only; where buildings go is yours to place.',
      'Move it or clear it in tending; it stays where you left it through every session.',
    ],
  },
  Front: {
    title: 'Front',
    body: [
      'The line where the hive’s ground meets the shell’s. Soldiers strike the shell’s cells along it, wearing down their hold; a cell whose hold reaches 0 changes side. Each meeting of a held cell and one of hers is an edge, and the front has room for four soldiers across each.',
      'One word reads the front: Advancing, Pushed back, Holding or Stalled.',
    ],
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
      'A building on one cell gives the hive room or honey. Each kind costs points of the allowance, never honey, and takes its cell from the workers, a comb’s apart. Ground lost to the shell turns its building back into a site.',
      `A nursery, a lodge or an armoury has ${TUNING.nursery.levels} levels. Builders build one up only when you order it under Buildings, first entry first: level 2 takes ${TUNING.raising.work[0]} work and ${TUNING.raising.honey[0]} honey, level 3 ${TUNING.raising.work[1]} and ${TUNING.raising.honey[1]}.`,
    ],
  },
  Nursery: {
    title: 'Nursery',
    body: [`A building with room for ${TUNING.nursery.room} nurses a level. They nurse at its cell’s warmth, so it is worth most near the Heart. ${TUNING.nursery.points} point.`],
  },
  Lodge: {
    title: 'Lodge',
    body: [`A building with room for ${TUNING.lodge.room} more builders a level, beyond the hive’s own ${TUNING.builders.room}. They build at its cell’s warmth, the warmest places filled first. ${TUNING.lodge.points} point.`],
  },
  Armoury: {
    title: 'Armoury',
    body: [`A building with room for ${TUNING.armoury.room} champion a level. ${TUNING.armoury.points} point.`],
  },
  Comb: {
    title: 'Comb',
    body: [`A building for honey. Its cell takes ${TUNING.comb.workers} more workers, and each makes ×${TUNING.comb.yield} the honey there. It is worth most where honey is: on a deposit, the richest best. ${TUNING.comb.points} point.`],
  },
  Chandlery: {
    title: 'Chandlery',
    body: [`A building for wax, on a shell that sends husks. Every cell of the hive holds ${TUNING.chandlery.walls} more wall a level, wherever it stands, and a cell just taken starts with as many more. Its place never matters. ${TUNING.chandlery.points} point.`],
  },
  Nectary: {
    title: 'Nectary',
    body: [`A building for honey, granted by ♀’s level 2. Each held deposit beside it gives ×${TUNING.nectary.honey} honey, on top of a comb’s ×${TUNING.comb.yield} there. A cell’s yield never changes. It stands between deposits, never on one, and is worth most beside the most. ${TUNING.nectary.points} point.`],
  },
  Nurse: {
    title: 'Nurse',
    body: [`A caste that quickens the hatching: each adds ${+(TUNING.nurse.hatch * 3600).toFixed(0)} bees an hour at the warmth of its place, before brood, Quickening and ♃’s blessing multiply it. Nurses neither harvest nor strike. The hive has room for them only in its nurseries.`],
  },
  Champion: {
    title: 'Champion',
    body: [
      `A soldier trained for honey while an armoury, or ♂ from its level 1, has room: the first costs ${TUNING.champions.price} honey, each next ×${TUNING.champions.growth}. Champions stand beside the first cell the push points at, where the soldiers gain room for them.`,
      'In a session the hive trains one by itself whenever it can, unless you untick it under Buildings; in tending only `Train` does. An armoury taken down returns the champions past its room to the soldiers.',
    ],
  },
  Placement: {
    title: 'Placement',
    body: ['Putting a building on a cell, in tending and nowhere else: choose a kind under Buildings, then click cells. It needs its points free. On held ground it stands at once; on the shell’s ground it is a site. The Heart and the shell’s heart never take one. Moving a building or site is placement too, and free.'],
  },
  Site: {
    title: 'Site',
    body: ['A building placed on the shell’s ground. The map draws it in outline only. It holds its points and waits for its ground. The map is the hive’s plan; there is no list.'],
  },
  Deployment: {
    title: 'Deployment',
    body: ['The hive raising a site during a session or breather, without you, once its ground is held: one a second, the one nearest the Heart first. The building rises on its cell.'],
  },
  Allowance: {
    title: 'Allowance',
    body: [
      `The points buildings and sites may hold in all: ${TUNING.allowance}, and one more for each point bought with honey beside it. Each point bought costs more than the last, and lasts until the swarm.`,
      'A planet’s level grants points too, at set levels. They join the same budget, and the swarm keeps them: a planet’s level is never lost.',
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
    body: [`A kind of strength. Each level adds ${PER_LEVEL} to the honey every worker makes, so the ledger’s honey a second rises.`],
  },
  Craft: {
    title: 'Craft',
    body: [`A kind of strength. Each level adds ${PER_LEVEL} to every builder’s work, so the cells the builders build up reach their next level sooner.`],
  },
  Brood: {
    title: 'Brood',
    body: [
      'The hive’s bees as a count that grows by itself, a fraction at a time, faster the more ground the hive holds. Each bee hatches to the caste mix.',
      `Brood is also a kind of strength. Each level adds ${PER_LEVEL} to the hatching, the nurses’ part with it, so more bees come out on the map.`,
    ],
  },
  Stingers: {
    title: 'Stingers',
    body: [`A kind of strength. Each level adds ${PER_LEVEL} to every soldier’s strike, so the cells the soldiers strike fall sooner.`],
  },
  'Wax processing': {
    title: 'Wax processing',
    body: [`A kind of strength, on a shell that sends husks. Each level adds ${PER_LEVEL} to the wax every worker lays, so the walls fill sooner after a husk.`],
  },
  Wax: {
    title: 'Wax',
    body: [
      `Walls the hive’s cells of the front stand in against her husks: ${TUNING.wax.wall} wax each, ${TUNING.wax.walls} to a cell, one more for each chandlery level. Wax stays as the front moves.`,
      `Workers lay it before any makes honey, ${TUNING.wax.layers} to a cell, at its warmth. A wall needs a scaffold, raised for honey by itself once a cell’s walls are full, as many as you keep: ${TUNING.wax.scaffold} honey for the first, dearer above it, far dearer as her alarm rises.`,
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
  Tribute: {
    title: 'Tribute',
    body: [
      `The royal jelly a shell pays after its fall, until the hive swarms: ${TUNING.tribute.share * 100}% of its last bounty for each hour the hive plays. Only a focus session or a breather plays it, so a breather pays ×${TUNING.breather} as fast, and tending pays nothing.`,
    ],
  },
  Swarm: {
    title: 'Swarm',
    body: [
      'The hive leaving the shell it attempts, for the bivouac. Once any shell has fallen you may swarm in tending at any time, from a fallen shell or one still standing, which pays no bounty.',
      'Honey, strength, buildings and ground are left behind. Sites are cleared too: each shell has its own formation. Royal jelly, habits, planet time and the orders go with the hive.',
    ],
  },
  Bivouac: {
    title: 'Bivouac',
    body: ['The pause between shells, entered by swarming. Here you choose the next shell from the ladder drawn as the Tree of Life, each shell on the sphere she is averse to, and see its ground as the hive will find it. No focus session or breather begins here; leaving begins the attempt in tending.'],
  },
  Ladder: {
    title: 'Ladder',
    body: ['The order in which shells open. Each holds harder than the last. Propylaia, the first, is open from the start; every other shell opens on the first fall of the one before it, never on royal jelly; any shell already defeated may be attempted again.'],
  },
  'Queen power': {
    title: 'Queen power',
    body: [
      'A permanent hive-wide upgrade, bought with royal jelly in the bivouac and nowhere else. Each level costs more than the last, and every attempt after begins with it in place; the swarm never clears it.',
      'Fecund starts the brood larger. Viaticum starts the attempt with honey. Quickening speeds the hatching, with the brood’s strength. Each first level costs the same. Temenos is offered no more; a hive that holds it keeps it, doing nothing.',
    ],
  },
  Vow: {
    title: 'Vow',
    body: [
      `A hardship you bind the next attempt to, for a larger bounty. Once two shells have fallen, the bivouac offers vows to take or set aside; leaving it binds them until the swarm. Each multiplies the bounty ×${TUNING.vows.bounty}, and vows taken together multiply theirs.`,
      `Adamant makes the shell’s ground recover ×${TUNING.vows.recovery}. Unwalled starts every cell the hive takes with no walls. Ascesis starts and hatches the brood ×${TUNING.vows.brood}.`,
    ],
  },
  Achievement: {
    title: 'Achievement',
    body: [
      'A deed done once on the ladder, such as a shell taken under a vow. Each multiplies one rate the hive already has by a little, for good. The bivouac lists those held, the Heart names them during an attempt, and the return report names one as it is won.',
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
    body: [`A session of at least ${TUNING.banking.minCredited / 60} credited minutes banks one breather. Take it and step away from the screen: the hive plays ×${TUNING.breather} as fast while it runs, faster with ☽’s blessing. It ends by itself. One is banked at a time; a newer one replaces it.`],
  },
  Habit: {
    title: 'Habit',
    body: ['A real-world practice: a name and one planet. Each planet holds at most one habit. Its sessions’ minutes count toward that planet’s time, and every session’s toward ☉’s. Archive a habit to set it aside; its history stays.'],
  },
  'Planet level': {
    title: 'Planet level',
    body: [
      'A planet’s lifelong standing, earned by credited focus on its habit; ☉’s by every session. Levels never fall: no swarm, re-attunement or archive takes one away.',
      `At set levels a planet grants the hive something for good: ${optionLevels()}; ${allowanceLevels()}. Click a planet for its hours and grants.`,
    ],
  },
  Blessing: {
    title: 'Blessing',
    body: [
      `Each planet also blesses the hive, always, in its domain: one rate, raised by ${percent(TUNING.blessings.Sun)}% of itself for each of ☉’s levels and ${percent(TUNING.blessings.Moon)}% for each level of every other planet. It acts from the first level. Nothing is chosen and nothing is spent.`,
      blessingRates(true),
    ],
  },
};

/** The Blessing entry's rates, ♄'s wax among them only where `wax` is shown (#346: nothing of wax on a shell whose heart sends no husks). */
function blessingRates(wax: boolean): string {
  return `Harvest (☉): the honey each worker makes. Breathers (☽): how fast the hive plays in one. Expansion (☿): the shell’s recovery, divided. Deposits (♀): the honey made on them. Strike (♂): each soldier’s. Hatching (♃): the brood’s growth.${wax ? ' Wax (♄): each worker’s laying.' : ''}`;
}

/** `concept`'s entry as `state` shows it: the Blessing's without ♄'s wax where nothing of wax is shown. */
const entryOn = (state: GameState, concept: Concept): Entry =>
  concept === 'Blessing' && !showsWalls(state) ? { ...ENTRIES.Blessing, body: [ENTRIES.Blessing.body[0]!, blessingRates(false)] } : ENTRIES[concept];

/** A step as whole percent: 0.05 is 5. */
function percent(step: number): number {
  return Math.round(step * 100);
}

/** The kinds and the champions' room granted, each with its planet and level, in the table's order: `room for a champion at ♂ level 1, the nectary at ♀ level 2`. */
function optionLevels(): string {
  return TUNING.options.flatMap((o) => (isAllowance(o.grant) ? [] : [`${o.grant.type === 'kind' ? 'the ' : ''}${grantName(o.grant)} at ${PLANET_SYMBOL[o.planet]} level ${o.level}`])).join(', ');
}

/** The levels that grant allowance points, planet by planet in Tree order: `allowance points, ♄ at level 5, ☉ at levels 3, 6 and 8`. */
function allowanceLevels(): string {
  const planets = PLANETS.map((p) => ({ p, levels: TUNING.options.filter((o) => o.planet === p && isAllowance(o.grant)).map((o) => o.level) })).filter((x) => x.levels.length > 0);
  return ['allowance points', ...planets.map(({ p, levels }) => `${PLANET_SYMBOL[p]} at ${levelList(levels)}`)].join(', ');
}

export interface GrimoireProps {
  state: GameState;
  /** The page opened: UI state, never saved. */
  entry: Signal<Page | null>;
  dispatch: (action: Action) => void;
  now: () => number;
}

/**
 * The Grimoire view: the appeared entries by title, and the opened one beside
 * them. Opening an unread entry reads it, and its dot clears.
 */
export function Grimoire({ state, entry, dispatch, now }: GrimoireProps) {
  const entries = grimoireEntries(state);
  // The map's plate, after the Opening.
  const pages: readonly { page: Page; seen: boolean }[] = [...entries.slice(0, 1).map((e) => ({ page: e.concept, seen: e.seen })), { page: MAP_PLATE, seen: true }, ...entries.slice(1).map((e) => ({ page: e.concept, seen: e.seen }))];
  const opened = pages.some((p) => p.page === entry.value) ? entry.value : null;
  const open = (page: Page, seen: boolean) => {
    entry.value = page;
    if (!seen && page !== MAP_PLATE) dispatch({ type: 'readEntry', concept: page, at: now() });
  };
  const shown = opened === MAP_PLATE ? { title: MAP_PLATE, body: MAP_WORDS } : opened ? entryOn(state, opened) : null;
  return (
    <section class="grimoire" aria-label="Grimoire" data-open={opened ? true : undefined}>
      <h2 class="visually-hidden">Grimoire</h2>
      <nav class="grimoire-index" aria-label="Entries">
        <ul class="grimoire-list">
          {pages.map(({ page, seen }) => (
            <li key={page}>
              <button type="button" aria-pressed={page === opened} data-unseen={!seen || undefined} onClick={() => open(page, seen)}>
                {page === MAP_PLATE ? MAP_PLATE : ENTRIES[page].title}
              </button>
            </li>
          ))}
        </ul>
      </nav>
      <div class="grimoire-page">
        {shown ? (
          <article class="grimoire-entry" aria-label={shown.title}>
            <button type="button" class="quiet back" onClick={() => (entry.value = null)}>
              All entries
            </button>
            <h3>{shown.title}</h3>
            {shown.body.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
            {opened === MAP_PLATE && <MapPlate shell={shellOf(state)} />}
          </article>
        ) : (
          <p class="grimoire-empty">Open an entry to read it.</p>
        )}
      </div>
    </section>
  );
}
