/**
 * The Grimoire (spec 03, Grimoire; recovered from the game as built's): the
 * entries that have appeared in play, by title, and the one opened, read in
 * place. Voluntary: no popups, no tours, one quiet dot on each unread entry
 * and on the view's button. The words name things; none teaches the Tree.
 * On the sheet (ADR 0024; #371) the index is a column of its own, its
 * entries in groups under a rule and a caption, and an entry is its words
 * with the marks the map draws for its thing beside them (`GrimoireMarks`).
 */
import type { Signal } from '@preact/signals';
import { CONCEPTS, grimoireEntries, showsWalls, type Action, type Concept, type GameState } from '../engine/engine';
import { ENTRIES, entryOn, MAP_PLATE, mapWords, type Page } from './grimoireEntries';
import { Marks } from './GrimoireMarks';

export { ENTRIES, MAP_PLATE, type Entry, type Page } from './grimoireEntries';

/** The index's groups, in its order: each caption and the concept it begins at. The Opening and the map's plate lead it, under no caption. */
const GROUPS: readonly { readonly name: string; readonly from: Concept }[] = [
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

/** The group `concept` is listed under: the last whose first concept is at or before it in the Grimoire's order; none for the Opening. */
const groupOf = (concept: Concept): string | null => GROUPS.filter((g) => CONCEPTS.indexOf(g.from) <= CONCEPTS.indexOf(concept)).at(-1)?.name ?? null;

/** The listed pages in the index's groups: the Opening and the map's plate first, then each group that has an entry, in order. A group with none is not drawn, and leaves no gap. */
function grouped(state: GameState): readonly { readonly name: string | null; readonly pages: readonly Listed[] }[] {
  const groups: { name: string | null; pages: Listed[] }[] = [];
  for (const e of grimoireEntries(state)) {
    const name = groupOf(e.concept);
    if (groups.at(-1)?.name !== name || groups.length === 0) groups.push({ name, pages: [] });
    groups.at(-1)!.pages.push({ page: e.concept, seen: e.seen });
    // The map's plate, after the Opening: the UI's alone, so it carries no unseen dot.
    if (e.concept === 'Opening') groups.at(-1)!.pages.push({ page: MAP_PLATE, seen: true });
  }
  return groups;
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
  const groups = grouped(state);
  const pages = groups.flatMap((g) => g.pages);
  const opened = pages.some((p) => p.page === entry.value) ? entry.value : null;
  const open = (page: Page, seen: boolean) => {
    entry.value = page;
    if (!seen && page !== MAP_PLATE) dispatch({ type: 'readEntry', concept: page, at: now() });
  };
  const shown = opened === MAP_PLATE ? { title: MAP_PLATE, body: mapWords(showsWalls(state)) } : opened ? entryOn(state, opened) : null;
  return (
    <section class="grimoire" aria-label="Grimoire" data-open={opened ? true : undefined}>
      <h2 class="visually-hidden">Grimoire</h2>
      <nav class="grimoire-index" aria-label="Entries">
        {groups.map((group) => (
          <section key={group.name ?? ''} class="grimoire-group" aria-label={group.name ?? undefined}>
            {group.name && <h3>{group.name}</h3>}
            <ul class="grimoire-list">
              {group.pages.map(({ page, seen }) => (
                <li key={page}>
                  <button type="button" aria-pressed={page === opened} data-unseen={!seen || undefined} onClick={() => open(page, seen)}>
                    {page === MAP_PLATE ? MAP_PLATE : ENTRIES[page].title}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </nav>
      <div class="grimoire-page">
        {shown && opened ? (
          <article class="grimoire-entry" aria-label={shown.title}>
            <button type="button" class="quiet back" onClick={() => (entry.value = null)}>
              All entries
            </button>
            <h3>{shown.title}</h3>
            <div class="entry-words">
              {shown.body.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
            <Marks page={opened} state={state} />
          </article>
        ) : (
          <p class="grimoire-empty">Open an entry to read it.</p>
        )}
      </div>
    </section>
  );
}
