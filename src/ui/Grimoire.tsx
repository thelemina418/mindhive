/**
 * The Grimoire (spec 03, Grimoire; recovered from the game as built's): the
 * entries that have appeared in play, in sections, and the section opened
 * laid out as one page to scroll through, every entry of it at once (#407).
 * Voluntary: no popups, no tours, one quiet dot on each unread entry, on its
 * section and on the view's button. The words name things; none teaches the
 * Tree. On the sheet (ADR 0024; #371) the index is a column of its own, each
 * section's name over its entries, each a link to it on its section's page,
 * and on a phone a row of the sections' names; an entry on the page is its
 * title, its words and the marks the map draws for its thing (`GrimoireMarks`).
 */
import type { Signal } from '@preact/signals';
import { useLayoutEffect, useRef } from 'preact/hooks';
import { CONCEPTS, grimoireEntries, showsWalls, type Action, type Concept, type GameState } from '../engine/engine';
import { ENTRIES, entryOn, MAP_PLATE, mapWords, type Page } from './grimoireEntries';
import { Marks } from './GrimoireMarks';

export { ENTRIES, MAP_PLATE, type Entry, type Page } from './grimoireEntries';

/** The Opening's section: the Opening and the map's plate, before every caption. */
export const OPENING_SECTION = 'The Opening';

/** The sections, in the Grimoire's order: each name and the concept it begins at. */
const SECTIONS: readonly { readonly name: string; readonly from: Concept }[] = [
  { name: OPENING_SECTION, from: 'Opening' },
  { name: 'The hive', from: 'Heart' },
  { name: 'Buildings', from: 'Building' },
  { name: 'Strength', from: 'Strength' },
  { name: 'Push back', from: 'Wax' },
  { name: 'Shells', from: 'Shell' },
  { name: 'The ladder', from: 'Ladder' },
  { name: 'Focus', from: 'Focus session' },
];

interface Listed {
  readonly page: Page;
  readonly seen: boolean;
}

interface Section {
  readonly name: string;
  readonly pages: readonly Listed[];
}

/** The section `concept` is in: the last whose first concept is at or before it in the Grimoire's order. */
const sectionOf = (concept: Concept): string => SECTIONS.filter((g) => CONCEPTS.indexOf(g.from) <= CONCEPTS.indexOf(concept)).at(-1)!.name;

/** The section a page is in: the map's plate is the Opening's. */
export const sectionOfPage = (page: Page): string => (page === MAP_PLATE ? OPENING_SECTION : sectionOf(page));

/** The appeared pages in their sections, in order: a section with no entry yet is not drawn, and leaves no gap. */
function sectioned(state: GameState): readonly Section[] {
  const sections: { name: string; pages: Listed[] }[] = [];
  for (const e of grimoireEntries(state)) {
    const name = sectionOf(e.concept);
    if (sections.at(-1)?.name !== name) sections.push({ name, pages: [] });
    sections.at(-1)!.pages.push({ page: e.concept, seen: e.seen });
    // The map's plate, after the Opening: the UI's alone, so it carries no unseen dot.
    if (e.concept === 'Opening') sections.at(-1)!.pages.push({ page: MAP_PLATE, seen: true });
  }
  return sections;
}

/** A page's element id, for the index's links and the page's headings. */
const idOf = (page: Page) => `grimoire-${page.replace(/[^A-Za-z0-9]+/g, '-').toLowerCase()}`;
/** Scrolls `page`'s entry into view and takes focus to it, so a screen reader reads on from its title. */
function reach(root: HTMLElement, page: Page) {
  const el = root.querySelector<HTMLElement>(`#${idOf(page)}`);
  el?.scrollIntoView?.({ block: 'start' });
  el?.focus({ preventScroll: true });
}
const titleOf = (page: Page) => (page === MAP_PLATE ? MAP_PLATE : ENTRIES[page].title);

export interface GrimoireProps {
  state: GameState;
  /** The section opened, by name; none for the first: UI state, never saved. */
  section: Signal<string | null>;
  /** The entry linked to, scrolled into view and marked on its section's page; none when a section was opened by its name. UI state, never saved. Set it, with the view, to open the Grimoire at an entry. */
  entry: Signal<Page | null>;
  dispatch: (action: Action) => void;
  now: () => number;
}

/**
 * The Grimoire view: its sections, and the opened one's page beside them,
 * every entry of it laid out to scroll through. Opening a section reads its
 * unread entries; their dots stay on the page while the view is open, and
 * clear from the section's name and the view's button at once.
 */
export function Grimoire({ state, section, entry, dispatch, now }: GrimoireProps) {
  const sections = sectioned(state);
  const linked = entry.value !== null && sections.some((g) => g.pages.some((p) => p.page === entry.value)) ? entry.value : null;
  const wanted = linked === null ? section.value : sectionOfPage(linked);
  const open = sections.find((g) => g.name === wanted) ?? sections[0];
  // The entries unread when their section was opened, dotted on its page while the view is open though they are read.
  const fresh = useRef(new Set<Page>());
  for (const p of open?.pages ?? []) if (!p.seen) fresh.current.add(p.page);
  const unread = (open?.pages ?? []).filter((p) => !p.seen && p.page !== MAP_PLATE).map((p) => p.page as Concept);
  const unreadKey = unread.join('|');
  useLayoutEffect(() => {
    for (const concept of unread) dispatch({ type: 'readEntry', concept, at: now() });
  }, [unreadKey]);
  const pageRef = useRef<HTMLDivElement>(null);
  const shownBefore = useRef<string | null>(null);
  // A link to an entry scrolls it into view and takes focus to it; a section opened by its name starts at its head. The view's first drawing scrolls nowhere.
  useLayoutEffect(() => {
    const root = pageRef.current;
    if (!root || !open) return;
    const before = shownBefore.current;
    shownBefore.current = open.name;
    if (linked !== null) reach(root, linked);
    else if (before !== null && before !== open.name) {
      root.scrollTop = 0;
      if (root.getBoundingClientRect().top < 0) root.scrollIntoView?.({ block: 'start' });
    }
  }, [linked, open?.name]);
  if (!open) return null;
  const toSection = (name: string) => {
    entry.value = null;
    section.value = name;
  };
  const toEntry = (page: Page) => {
    // Linking the entry already marked scrolls to it again.
    if (entry.value === page && pageRef.current) reach(pageRef.current, page);
    entry.value = page;
  };
  const headingId = `grimoire-section-${idOf(open.pages[0]!.page)}`;
  return (
    <section class="grimoire" aria-label="Grimoire">
      <h2 class="visually-hidden">Grimoire</h2>
      <nav class="grimoire-index" aria-label="Sections">
        <ul class="grimoire-sections">
          {sections.map((g) => {
            const isOpen = g === open;
            return (
              <li key={g.name}>
                <button type="button" class="grimoire-section-name" aria-current={isOpen ? 'page' : undefined} data-unseen={g.pages.some((p) => !p.seen) || undefined} onClick={() => toSection(g.name)}>
                  {g.name}
                </button>
                <ul class="grimoire-list" aria-label={`In ${g.name}`} data-open={isOpen || undefined}>
                  {g.pages.map(({ page, seen }) => (
                    <li key={page}>
                      <button type="button" aria-current={page === linked ? 'location' : undefined} data-unseen={!seen || fresh.current.has(page) || undefined} onClick={() => toEntry(page)}>
                        {titleOf(page)}
                      </button>
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ul>
      </nav>
      <div class="grimoire-page" ref={pageRef}>
        <section class="grimoire-section" aria-labelledby={headingId} data-section={open.name}>
          <h3 id={headingId} class="grimoire-section-title">
            {open.name}
          </h3>
          {open.pages.map(({ page }) => {
            const shown = page === MAP_PLATE ? { title: MAP_PLATE, body: mapWords(showsWalls(state)) } : entryOn(state, page);
            return (
              <article key={page} id={idOf(page)} class="grimoire-entry" tabIndex={-1} aria-label={shown.title} data-marked={page === linked || undefined} data-unseen={fresh.current.has(page) || undefined}>
                <h4>{shown.title}</h4>
                <div class="entry-words">
                  {shown.body.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </div>
                <Marks page={page} state={state} />
              </article>
            );
          })}
        </section>
      </div>
    </section>
  );
}
