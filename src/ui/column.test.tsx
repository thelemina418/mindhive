// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { acted } from '../engine/cadence.test-helper';
import { lastCell } from '../engine/ground.test-helper';
import { advanceTo, initialState, showsBuildings, showsStrength, type GameState } from '../engine/engine';

const MIN = 60_000;

/** The App drawn for `state`; `redraw` draws it again for a new state, in the same App, as a host's frame does. */
function draw(first: GameState) {
  const state = signal(first);
  const root = document.createElement('div');
  document.body.append(root);
  const app = <App state={state} dispatch={() => {}} now={() => 0} view={signal<View>('hive')} selected={signal<string | null>(null)} saves={{ exportText: () => '', importText: () => true, clearSave: () => {} }} />;
  render(app, root);
  return {
    root,
    redraw(next: GameState) {
      state.value = next;
      render(app, root);
    },
  };
}

const seen = (): GameState => acted(advanceTo(initialState(5), 0), { type: 'seeOpening', at: 0 });
/** `seen()` after an untimed focus session of `minutes`, ended; the return report still open unless `dismissed`. */
const after = (minutes: number, dismissed = true): GameState => {
  const ended = acted(advanceTo(acted(seen(), { type: 'beginFocus', habit: null, minutes: null, at: 0 }), minutes * MIN), { type: 'endFocus', at: minutes * MIN });
  return dismissed ? acted(ended, { type: 'dismiss', at: minutes * MIN }) : ended;
};

const text = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, ' ').trim();
/** The tab strip's slots in order: a tab's name, or null for a slot not yet disclosed. */
const strip = (root: Element) => [...root.querySelectorAll('.tabs > *')].map((el) => (el.getAttribute('role') === 'tab' ? text(el) : null));
const shown = (root: Element) => [...root.querySelectorAll('.column .panel:not([hidden]) > section')].map((s) => s.getAttribute('aria-label'));
const tab = (root: Element, name: string) => [...root.querySelectorAll<HTMLButtonElement>('[role="tab"]')].find((t) => text(t) === name);

afterEach(() => {
  document.body.innerHTML = '';
});

describe("the hive screen's column (#301)", () => {
  it('opens with the Inspector, empty, and the orders, the tab strip standing empty: one tab is not a choice', () => {
    const { root } = draw(seen());
    const column = root.querySelector('.column')!;
    expect(column.firstElementChild?.matches('.inspector[data-empty]')).toBe(true);
    expect(column.querySelector('.tabs')).not.toBeNull();
    expect(strip(root)).toEqual([]);
    expect(shown(root)).toEqual(['Orders']);
  });

  it('shows Buildings in its own slot when the buildings panel would show, Strength’s slot standing empty until it would', () => {
    const s = after(11);
    expect([showsBuildings(s), showsStrength(s)]).toEqual([true, false]);
    const { root } = draw(s);
    expect(strip(root)).toEqual(['Orders', null, 'Buildings']);
    expect(tab(root, 'Orders')?.getAttribute('aria-selected')).toBe('true');
  });

  it('keeps a tab once shown, in its place, though the honey falls back under every price', () => {
    const rich = after(50);
    expect(showsStrength(rich)).toBe(true);
    const app = draw(rich);
    expect(strip(app.root)).toEqual(['Orders', 'Strength', 'Buildings']);
    app.redraw(seen());
    expect(showsBuildings(seen()) || showsStrength(seen())).toBe(false);
    expect(strip(app.root)).toEqual(['Orders', 'Strength', 'Buildings']);
  });

  it('switches the one panel on show, the tab selected filled, and keeps the tabs viewable in focus with the panel’s controls disabled', async () => {
    const s = after(50);
    const app = draw(s);
    tab(app.root, 'Strength')!.click();
    await Promise.resolve();
    app.redraw(s);
    expect(shown(app.root)).toEqual(['Strength']);
    expect(tab(app.root, 'Strength')?.getAttribute('aria-selected')).toBe('true');
    const focus = acted(s, { type: 'beginFocus', habit: null, minutes: null, at: 50 * MIN });
    app.redraw(focus);
    tab(app.root, 'Buildings')!.click();
    await Promise.resolve();
    app.redraw(focus);
    expect(tab(app.root, 'Buildings')?.disabled).toBe(false);
    expect(shown(app.root)).toEqual(['Buildings']);
    expect([...app.root.querySelectorAll<HTMLButtonElement>('[aria-label="Buildings"] button')].every((b) => b.disabled)).toBe(true);
  });

  it('draws the return report over the column, never before the map', () => {
    const { root } = draw(after(11, false));
    const report = root.querySelector('[aria-label="Return report"]')!;
    expect(report.parentElement?.matches('.column')).toBe(true);
    expect(root.querySelector('main.hive')?.previousElementSibling).toBeNull();
  });

  it('keeps the frame in the bivouac: the faint map, the Inspector, the bivouac’s panel, and the ledger’s slots empty before Royal jelly', () => {
    const fell = acted(advanceTo(acted(advanceTo(lastCell(), 0), { type: 'seeOpening', at: 0 }, { type: 'beginFocus', habit: null, minutes: 10, at: 0 }), 10 * MIN), { type: 'endFocus', at: 10 * MIN });
    const { root } = draw(acted(fell, { type: 'dismiss', at: 10 * MIN }, { type: 'swarm', at: 10 * MIN }));
    expect(root.querySelector('.frame[data-bivouac] main.hive svg.map.faint')).not.toBeNull();
    expect(root.querySelector('.column .inspector')).not.toBeNull();
    expect(shown(root)).toEqual(['Bivouac']);
    expect(strip(root)).toEqual([]);
    expect([...root.querySelectorAll('.ledger')].map((l) => [l.getAttribute('data-slot'), text(l)])).toEqual([
      ['honey', ''],
      ['bees', ''],
      ['front', ''],
      ['jelly', 'Royal jelly · 10'],
    ]);
  });
});
