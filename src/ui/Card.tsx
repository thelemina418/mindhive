/**
 * The tutorial's cards (spec 10, The cards; #507, #668): what to do next, plainly,
 * the words that name a control in bold, in ink where the rest of the sheet is
 * paper, with a ring round what it names (`first-hive.css`). One at a time (`cardShown`). Two stand
 * in the panel's column, under the Buildings they name (`standsBeside`); the others are in the
 * Inspector's block while no cell is selected, at its size. So a card is
 * never over the map, pushes nothing (DESIGN.md, The No-Shift Rule) and stops
 * no play; a cell pressed takes the block, and one only pointed at doesn't. Past the Gate the crossroads have
 * one of their own (`CrossroadsCard`), over the page, until the first swarm.
 */
import type { ComponentChildren } from 'preact';
import { atTheEnd, breatherRate, cardShown, fallen, leadsNext, newcomer, queenWaits, shellById, swarmsTo, within, type CardId, type GameState, type HeroId } from '../engine/engine';
import { fmt } from '../engine/num';
import { JellyAmount } from './goodsArt';
import { HERO_NAMES } from './heroWords';
import { phone } from './phone';
import { word } from './words';

const CARDS: Readonly<Record<CardId, (s: GameState) => { readonly title: string; readonly body: ComponentChildren }>> = {
  raise: () => ({
    title: 'Raise your first buildings',
    body: (
      <>
        Your hive has some honey to begin with. {phone.value ? <>Go to the <b>Hive</b> and raise</> : <>Raise</>} the <b>Heart</b> for more honey, the <b>Nursery</b> for more bees, and then whatever you like the look of.
      </>
    ),
  }),
  focus: () => ({
    title: 'Start a focus session',
    body: (
      <>
        The hive works while you do. Press <b>Begin focus</b>, choose a planet and a length, then go and do something else. The bees take ground and make honey while you’re away, even with this page closed.
      </>
    ),
  }),
  tend: () => ({
    title: 'Spend what the hive made',
    body: (
      <>
        The hive is still until your next session, so take your time. {phone.value ? <>Go to the <b>Hive</b> and raise any building</> : <>Raise any of the <b>Buildings</b></>} you like the look of, or select a <b>cell</b> on the map to see what it holds.
      </>
    ),
  }),
  again: () => ({
    title: 'Back to your own work',
    body: (
      <>
        That’s all the honey for now. Press <b>Begin focus</b> again to make more.
      </>
    ),
  }),
  queen: () => ({
    title: 'Give your royal jelly',
    body: (
      <>
        {phone.value ? <>Go to the <b>Crossroads</b></> : <>Press the <b>signpost</b> over the map</>}, then <b>Choose a power</b>. Each makes this hive and every one after it stronger, and strike takes ground the soonest.
      </>
    ),
  }),
  breather: () => ({
    title: 'Take a breather',
    body: (
      <>
        Press the <b>cup</b> beside Begin focus and step away from your desk. The hive works {word(breatherRate())} times as fast until the breather ends.
      </>
    ),
  }),
  planets: () => ({
    title: 'Your planets keep your time',
    body: 'Every session counts toward the planet you gave it to. Each level makes that planet’s building stronger, in every hive, for good.',
  }),
  stalled: () => ({
    title: 'The front has stalled',
    body: (
      <>
        Nothing is lost: the hive still makes honey and bees. Raise the <b>Armoury</b> for more soldiers, or begin another session and let the hive grow.
      </>
    ),
  }),
  wax: () => ({
    title: 'The hollow strikes back',
    body: (
      <>
        Husks fly from its heart and take back cells that have no wax. Raise the <b>Chandlery</b> for more chandlers to lay it.
      </>
    ),
  }),
  works: () => ({
    title: 'Place a Work',
    body: (
      <>
        Your Lodge allows one, and it makes the cell it stands on better at something. Point at a <b>shape</b> by the map to read what, press it, then press one of your cells. The builders put it up in your next session.
      </>
    ),
  }),
  veiled: () => ({
    title: 'Some ground blocks strikes',
    body: (
      <>
        Soldiers barely mark veiled ground. Raise the <b>Shrine</b> for more melissae, who wear it down with magic.
      </>
    ),
  }),
  pollen: () => ({
    title: 'Send for pollen',
    body: (
      <>
        Some of the hollow’s cells hold pollen. Raise the <b>Dance floor</b> for more scouts to bring it home.
      </>
    ),
  }),
  research: () => ({
    title: 'Give your scouts something to study',
    body: (
      <>
        {phone.value ? <>Go to the <b>Hive</b> and press <b>Choose research</b></> : <>Press <b>Choose research</b> over the Buildings</>}, and queue what you like the look of. While you focus, some scouts fetch pollen and the others use it to study.
      </>
    ),
  }),
  swarm: (s) => ({
    title: 'Swarm to the next hollow',
    body: (
      <>
        Press <b>To the crossroads</b>, then <b>Swarm</b>. You leave this hive behind and begin a new one in {within(shellById(swarmsTo(s)))}. Your royal jelly, Heroes and planet levels come with you.
      </>
    ),
  }),
};

/** Whether `card` stands in the panel's column, under the Buildings it names. On a phone it is in the Inspector's block. */
export const standsBeside = (card: CardId | null): boolean => card === 'raise' || card === 'tend';

export function Card({ state: s, card, beside = false }: { state: GameState; card: CardId; beside?: boolean }) {
  const { title, body } = CARDS[card](s);
  return (
    <aside class={beside ? 'card beside' : 'inspector card'} aria-label="What to do next" data-card={card}>
      <div class={beside ? undefined : 'inspector-read'}>
        <h2>{title}</h2>
        <p>{body}</p>
      </div>
    </aside>
  );
}

/**
 * What to do next, at the head of the crossroads, a thing at a time: first the
 * Queen, while nothing has been given and there is enough for a power,
 * with the way to the powers in the card; then what the page is for, until the first swarm,
 * and after it a Hero just met who may lead the next hive, until one is chosen or the hive swarms.
 * At the other end, that the hollows stop there for now.
 */
export function CrossroadsCard({ state: s, onQueen }: { state: GameState; onQueen: () => void }) {
  if (atTheEnd(s) && fallen(s)) return <EndCard />;
  const card = cardShown(s);
  const waits = queenWaits(s);
  if ((card === 'swarm' || card === 'queen') && waits > 0) return <QueenCard state={s} waits={waits} onQueen={onQueen} />;
  const met = fallen(s) ? newcomer(s) : null;
  if (met !== null) return <NewcomerCard state={s} met={met} />;
  if (card !== 'swarm') return null;
  return (
    <aside class="crossroads-card" aria-label="What to do next" data-card="crossroads">
      <h2>Plan your next hive</h2>
      <p>
        Every new hive is planned here. Pick the <b>Hero</b> who leads it, and open <b>The Oak</b> to choose its hollow. When you’re ready, press <b>Swarm</b>.{!phone.value && ' The signpost over the map brings you back here at any time.'}
      </p>
    </aside>
  );
}

function NewcomerCard({ state: s, met }: { state: GameState; met: HeroId }) {
  const leads = leadsNext(s);
  return (
    <aside class="crossroads-card" aria-label="What to do next" data-card="hero">
      <h2>Choose who leads your next hive</h2>
      <p>
        The <b>{HERO_NAMES[met]}</b> can lead one now. Pick it under <b>Hero</b>{leads !== null && `, or keep the ${HERO_NAMES[leads.id]}`}, before you swarm.
      </p>
    </aside>
  );
}

/** Where early access ends (#630), said once Mellivora has fallen and until the hive leaves it. */
function EndCard() {
  return (
    <aside class="crossroads-card" aria-label="What to do next" data-card="end">
      <h2>As high as the branches go, for now</h2>
      <p>
        Nosema waits across the gap, and is still being made. Until it opens, the hollows can be freed again: open <b>The Oak</b> to choose one, and take its <b>vow</b> for a harder hive that pays more. Your focus time, planets and royal jelly all go on.
      </p>
    </aside>
  );
}

function QueenCard({ state: s, waits, onQueen }: { state: GameState; waits: number; onQueen: () => void }) {
  const { shell } = s.ladder.defeats.at(-1)!;
  return (
    <aside class="crossroads-card" aria-label="What to do next" data-card="queen">
      <div>
        <h2>Give your royal jelly to the Queen</h2>
        <p>
          {shellById(shell).name} left you <JellyAmount>{fmt(s.jelly)}</JellyAmount>, enough for {waits === 1 ? 'a power' : `${word(waits)} powers`}. A hive’s honey, bees and buildings stay behind when you swarm. What you give the Queen doesn’t: each power makes this hive and every one after it stronger.
        </p>
      </div>
      <button type="button" aria-haspopup="dialog" onClick={onQueen}>
        Choose a power
      </button>
    </aside>
  );
}
