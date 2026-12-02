// @vitest-environment happy-dom
/**
 * The Grimoire's unseen dots in a real (happy-dom) document (#93): the list
 * scrolls inside its pane, so an unseen entry sorted below the fold carried
 * its dot out of sight while the tab's dot lit. Opening the view brings the
 * first unseen entry into view.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { createHost } from './host';
import { advance, apply, initialState, type Concept, type GameState } from '../engine/engine';

/** A first session ended and dismissed, so the Grimoire is open to visit, with `appeared` all seen but `unseen`. */
function withGrimoire(appeared: Concept[], unseen: Concept[]): GameState {
  // With no habit, so no planet has Dignity to disclose its entry.
  const begun = apply(initialState(), { type: 'beginFocus', habit: null, minutes: 25, at: 0 });
  const s = apply(apply(advance(begun, 60, 'focus'), { type: 'endFocus', at: 60_000 }), { type: 'dismiss', at: 60_000 });
  return { ...s, grimoire: { appeared, seen: appeared.filter((c) => !unseen.includes(c)) } };
}

/** Many entries, enough that the list runs past its pane on a laptop; `☉ Sun · Lv 3` sorts last. */
const MANY: Concept[] = ['Heart', 'Qliphoth', 'Element lock', 'Sanctum', 'Conquest', 'Sun', 'Moon', 'Mercury', 'Venus', 'Conduit', 'Route', 'Tint', 'Paths', 'Tree', 'Tide', 'Breather', 'Zodiac', 'Swarm', 'Royal jelly', 'Queen row', 'Sun 3'];

/** The App in a document on `view`, and every element scrolled into view, by its text. */
function mount(state: GameState, view: View) {
  const scrolled: string[] = [];
  vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(function (this: Element) {
    scrolled.push(this.textContent ?? '');
  });
  const host = createHost(state, 60_000);
  const shown = signal<View>(view);
  const root = document.createElement('div');
  document.body.append(root);
  act(() => {
    render(<App state={host.state} dispatch={host.dispatch} now={() => 60_000} picked={signal(null)} drag={signal(null)} inspected={signal(null)} begin={signal(null)} view={shown} entry={signal<Concept | null>(null)} />, root);
  });
  const button = (text: string) => [...root.querySelectorAll('button')].find((b) => b.textContent === text)!;
  return { root, scrolled, shown, button };
}

afterEach(() => {
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

describe('the Grimoire’s unseen dots in the document', () => {
  it('brings the first unseen entry into view when the Grimoire opens, so its dot shows with the tab’s', () => {
    const ui = mount(withGrimoire(MANY, ['Sun 3']), 'hive');
    expect(ui.button('Grimoire').hasAttribute('data-unseen')).toBe(true);
    act(() => ui.button('Grimoire').click());
    const dotted = [...ui.root.querySelectorAll('.grimoire-list button[data-unseen]')].map((b) => b.textContent);
    expect(dotted).toHaveLength(1);
    expect(dotted[0]).toMatch(/Sun · Lv 3$/);
    expect(ui.scrolled).toEqual(dotted);
  });

  it('brings none into view when every entry is seen', () => {
    const ui = mount(withGrimoire(MANY, []), 'hive');
    act(() => ui.button('Grimoire').click());
    expect(ui.scrolled).toEqual([]);
  });

  it('clears both dots once the entry is opened', () => {
    const ui = mount(withGrimoire(MANY, ['Sun 3']), 'grimoire');
    act(() => ui.root.querySelector<HTMLButtonElement>('.grimoire-list button[data-unseen]')!.click());
    expect(ui.root.querySelectorAll('[data-unseen]')).toHaveLength(0);
  });
});

describe('the Tree’s path rows in the document (spec 15)', () => {
  it('scrolls to a revealed path’s row when the path is clicked on the Tree, and opens nothing else', () => {
    const appeared: Concept[] = ['Heart', 'Qliphoth', 'Paths', 'Tree', 'Samekh'];
    const scrolled: string[] = [];
    vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(function (this: Element) {
      scrolled.push(this.id);
    });
    const host = createHost(withGrimoire(appeared, []), 60_000);
    const entry = signal<Concept | null>('Tree');
    const root = document.createElement('div');
    document.body.append(root);
    act(() => {
      render(<App state={host.state} dispatch={host.dispatch} now={() => 60_000} picked={signal(null)} drag={signal(null)} inspected={signal(null)} begin={signal(null)} view={signal<View>('grimoire')} entry={entry} />, root);
    });
    expect(root.querySelectorAll('[data-path-row]')).toHaveLength(1);
    scrolled.length = 0;
    act(() => void root.querySelector('[data-tree-path="Samekh"]')!.dispatchEvent(new MouseEvent('click', { bubbles: true })));
    expect(scrolled).toEqual(['tree-path-Samekh']);
    expect(entry.value).toBe('Tree');
    // An unrevealed path has no row to scroll to.
    scrolled.length = 0;
    act(() => void root.querySelector('[data-tree-path="Ayin"]')!.dispatchEvent(new MouseEvent('click', { bubbles: true })));
    expect(scrolled).toEqual([]);
  });

  it('counts what is yet to appear only once the toggle is on', () => {
    const ui = mount(withGrimoire(MANY, []), 'grimoire');
    expect(ui.root.textContent).not.toContain('yet to appear');
    act(() => ui.button('Count entries to come').click());
    expect(ui.root.textContent).toContain('yet to appear');
  });
});
