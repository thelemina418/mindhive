/**
 * The tutorial's cards (spec 10, The cards; #507, #668): what to do next, plainly,
 * the words that name a control in bold, in ink where the rest of the sheet is
 * paper, with a ring round what it names (`first-hive.css`). One at a time (`cardShown`). The first two stand
 * in the panel's column, by what they name (`standsBeside`); the others are in the
 * Inspector's block while no cell is inspected, at its size. So a card is
 * never over the map, pushes nothing (DESIGN.md, The No-Shift Rule) and stops
 * no play; a cell pointed at or selected takes the block. Past the Gate the crossroads have
 * one of their own (`CrossroadsCard`), over the page, until the first swarm.
 */
import type { ComponentChildren } from 'preact';
import { breatherRate, cardShown, shellById, swarmsTo, within, type CardId, type GameState, type Stage } from '../engine/engine';
import { word } from './words';

const CARDS: Readonly<Record<CardId, (s: GameState) => { readonly title: string; readonly body: ComponentChildren }>> = {
  focus: () => ({
    title: 'Start a focus session',
    body: (
      <>
        Press <b>Begin focus</b>, choose a planet and a length, then go and do your work. The bees take ground and make honey while you’re away.
      </>
    ),
  }),
  tend: () => ({
    title: 'Spend what the hive made',
    body: (
      <>
        The hive is still until your next session, so take your time. Raise any of the <b>Buildings</b> you like the look of, or select a <b>cell</b> on the map to see what it holds.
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
  swarm: (s) => ({
    title: 'Swarm to the next hollow',
    body: (
      <>
        Press <b>To the crossroads</b>, then <b>Swarm</b>. You leave this hive behind and begin a new one in {within(shellById(swarmsTo(s)))}. Your royal jelly, Heroes and planet levels come with you.
      </>
    ),
  }),
};

/** Whether `card` stands in the panel's column: `focus` under Begin focus while the column has nothing else, `tend` under the Buildings. On a phone `tend` is in the Inspector's block, over them. */
export const standsBeside = (card: CardId | null, stage: Stage): boolean => card === 'tend' || (card === 'focus' && stage === 'first');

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

/** What the crossroads are for, at the head of the page: while the swarm is what is next to do, and has never been done. */
export function CrossroadsCard({ state: s }: { state: GameState }) {
  if (cardShown(s) !== 'swarm') return null;
  return (
    <aside class="crossroads-card" aria-label="What to do next" data-card="crossroads">
      <h2>Plan your next hive</h2>
      <p>
        Every new hive is planned here. Pick the <b>Hero</b> who leads it, open <b>The Oak</b> to choose its hollow, and give royal jelly to the <b>Queen</b> to make every hive stronger. When you’re ready, press <b>Swarm</b>. The signpost over the map brings you back here at any time.
      </p>
    </aside>
  );
}
