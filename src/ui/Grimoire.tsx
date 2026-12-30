/**
 * The Grimoire (spec 03, Grimoire; #677): a dozen pages, one for each idea
 * the game has, each listed once what it explains has been met. A page is a
 * sentence, a drawing made of the map's own marks with a line to each part of
 * it, and what to do; its exact figures and the rest of the map's marks are
 * folded under it. Voluntary: no popups, no tours, one quiet dot on each page
 * unread and on the view's button; a page is read as it is opened. The index
 * is a column of its own, and on a phone a row held at the top.
 */
import type { Signal } from '@preact/signals';
import { useLayoutEffect, useRef } from 'preact/hooks';
import { grimoireEntries, type Action, type Concept, type GameState } from '../engine/engine';
import { figureOf, linePictures } from './GrimoireFigures';
import { Marks } from './GrimoireMarks';
import { wordsOf, type WordedPage } from './grimoireWords';
import { HollowPage } from './HollowPage';
import { Rich } from './Rich';

/** The index's groups, in the pages' order. */
const GROUPS: readonly { readonly name: string; readonly pages: readonly Concept[] }[] = [
  { name: 'Playing', pages: ['How it plays', 'The map', 'Bees and buildings', 'Orders'] },
  { name: 'Hollows', pages: ['Wax and unrest', 'Ground and demons', 'Pollen and abilities', 'Combs and Works'] },
  { name: 'Lasting', pages: ['Heroes', 'The crossroads', 'Planets and habits'] },
  { name: 'The story', pages: ['The hollows'] },
];

export interface GrimoireProps {
  state: GameState;
  /** The page opened; none for the first. UI state, never saved. Set it, with the view, to open the Grimoire at a page. */
  page: Signal<Concept | null>;
  dispatch: (action: Action) => void;
  now: () => number;
}

export function Grimoire({ state, page, dispatch, now }: GrimoireProps) {
  const listed = grimoireEntries(state);
  const open = listed.find((e) => e.concept === page.value) ?? listed[0]!;
  const root = useRef<HTMLDivElement>(null);
  const index = useRef<HTMLElement>(null);
  const before = useRef<Concept | null>(null);
  // Read as it is opened.
  useLayoutEffect(() => {
    if (!open.seen) dispatch({ type: 'readEntry', concept: open.concept, at: now() });
  }, [open.concept, open.seen]);
  // On a phone the names stand in one row: the open one is brought into it.
  useLayoutEffect(() => {
    const row = index.current;
    const name = row?.querySelector<HTMLElement>("[aria-current='page']");
    if (row && name && row.scrollWidth > row.clientWidth) row.scrollLeft = name.offsetLeft - (row.clientWidth - name.offsetWidth) / 2;
  }, [open.concept]);
  // A page turned to starts at its head, and is read on from there. The view's first drawing moves nothing.
  useLayoutEffect(() => {
    const turned = before.current !== null && before.current !== open.concept;
    before.current = open.concept;
    if (!turned || !root.current) return;
    root.current.scrollTop = 0;
    if (root.current.getBoundingClientRect().top < 0) root.current.scrollIntoView?.({ block: 'start' });
    root.current.querySelector<HTMLElement>('h3')?.focus({ preventScroll: true });
  }, [open.concept]);
  return (
    <section class="grimoire" aria-label="Grimoire">
      <h2 class="visually-hidden">Grimoire</h2>
      <nav class="grimoire-index" aria-label="Pages" ref={index}>
        {GROUPS.map(({ name, pages }) => {
          const here = listed.filter((e) => pages.includes(e.concept));
          return (
            here.length > 0 && (
              <div key={name} class="grimoire-group">
                <h3>{name}</h3>
                <ul>
                  {here.map(({ concept, seen }) => (
                    <li key={concept}>
                      <button type="button" aria-current={concept === open.concept ? 'page' : undefined} data-unseen={!seen || undefined} onClick={() => (page.value = concept)}>
                        {concept}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )
          );
        })}
      </nav>
      <div class="grimoire-page" ref={root}>
        <article aria-labelledby="grimoire-title" data-page={open.concept}>
          <h3 id="grimoire-title" tabIndex={-1}>
            {open.concept}
          </h3>
          {open.concept === 'The hollows' ? <HollowPage state={state} /> : <Worded page={open.concept} state={state} />}
        </article>
      </div>
    </section>
  );
}

/** A page's sentence, its drawing and the lines on it, what to do, and what is folded away. */
function Worded({ page, state }: { page: WordedPage; state: GameState }) {
  const { lede, key, todo, numbers } = wordsOf(page, state);
  const figure = figureOf(page, state);
  const pictures = linePictures(page, state);
  // The planets' table has no numbers on it, so its lines have none either.
  const numbered = figure !== null && page !== 'Planets and habits';
  return (
    <>
      <p class="lede">{lede}</p>
      <div class="grimoire-shown" data-beside={page === 'Planets and habits' || undefined}>
      {figure !== null && <div class="grimoire-figure">{figure}</div>}
      <ul class="grimoire-key" data-numbered={numbered || undefined} data-pictures={pictures.length > 0 ? (page === 'How it plays' ? 'wide' : 'beside') : undefined}>
        {key.map((line, i) => (
          <li key={line}>
            {numbered && <span class="key-number">{i + 1}</span>}
            {pictures[i] !== undefined && <span class="key-picture">{pictures[i]}</span>}
            <span>
              <Rich>{line}</Rich>
            </span>
          </li>
        ))}
      </ul>
      </div>
      <p class="grimoire-todo">
        <b>What to do.</b> <Rich>{todo}</Rich>
      </p>
      {/* Keyed, so a fold opened on one page isn't open on the next. */}
      <details key={`${page} numbers`} class="grimoire-fold">
        <summary>The numbers</summary>
        <ul>
          {numbers.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      </details>
      <Marks key={`${page} marks`} page={page} state={state} />
    </>
  );
}
