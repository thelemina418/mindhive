// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { browser, hived } from './tab.test-helper';
import { BUILT_V30 } from '../save/store.test-helper';
import { apply, initialState, type GameState } from '../engine/engine';

const H = 3600;

/** A hive past its Opening, its ☉ at 50h (level 8) and ☽ at 5h (level 4), carried into chunk 07. */
const carriedSave = (openingSeen = true): GameState => ({
  ...(openingSeen ? apply(hived(), { type: 'seeOpening', at: 0 }) : hived()),
  planetTime: { Sun: 50 * H, Moon: 5 * H },
  credited: 55 * H,
  carried: 'owed',
});

/** A tab in a fake browser on `seed`, drawn; `open` again is a reload. */
function inBrowser(seed: GameState) {
  const b = browser(seed);
  const open = () => {
    const tab = b.open();
    const root = document.createElement('div');
    document.body.append(root);
    const redraw = () =>
      render(
        <App
          state={tab.state}
          dispatch={tab.dispatch}
          now={b.now}
          view={signal<View>('hive')}
          selected={signal<string | null>(null)}
          saves={{ exportText: tab.exportText, importText: tab.importText, clearSave: tab.clearSave }}
        />,
        root,
      );
    redraw();
    return { tab, root, redraw };
  };
  return { b, open };
}

const plate = (root: Element) => root.querySelector('[aria-label="Carried"]');
const opening = (root: Element) => root.querySelector('[aria-label="Opening"]');
const text = (el: Element) => el.textContent?.replace(/\s+/g, ' ').trim();
const click = async (el: Element | null | undefined) => {
  if (!el) throw new Error('no such control');
  el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  await Promise.resolve();
};

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = '';
});

describe('the carried plate (spec 07, Disclosure)', () => {
  it('shows a carried save, in place of the screen, its readout lines and one dismiss control', () => {
    const { root } = inBrowser(carriedSave()).open();
    const shown = plate(root)!;
    expect([...shown.querySelectorAll('p:not(.carried-actions)')].map(text)).toEqual(['☉ Sun · level 8', '☽ Moon · level 4']);
    expect([...root.querySelectorAll('button')].map(text)).toEqual(['Continue']);
    expect(root.querySelector('svg.map')).toBeNull();
  });

  it('is marked seen when dismissed, and a reload never shows it again', async () => {
    const { b, open } = inBrowser(carriedSave());
    const first = open();
    await click(plate(first.root)?.querySelector('button'));
    first.redraw();
    expect(first.tab.state.value.carried).toBe('seen');
    expect(plate(first.root)).toBeNull();
    expect(first.root.querySelector('svg.map')).not.toBeNull();
    first.tab.page.pagehide();
    b.pass(1_000);
    expect(b.stored().carried).toBe('seen');
    expect(plate(open().root)).toBeNull();
  });

  it('shows after the Opening when both are owed', async () => {
    const { root, redraw } = inBrowser(carriedSave(false)).open();
    expect(opening(root)).not.toBeNull();
    expect(plate(root)).toBeNull();
    await click([...root.querySelectorAll('button')].find((b) => text(b) === 'Skip'));
    redraw();
    expect(opening(root)).toBeNull();
    expect(plate(root)).not.toBeNull();
  });

  it('shows once for an imported save of the game as built, after its Opening', async () => {
    const { tab, root, redraw } = inBrowser(apply(hived(), { type: 'seeOpening', at: 0 })).open();
    expect(tab.importText(BUILT_V30)).toBe(true);
    redraw();
    await click([...root.querySelectorAll('button')].find((b) => text(b) === 'Skip'));
    redraw();
    expect(text(plate(root)!)).toContain('☉ Sun · level 11');
    await click(plate(root)?.querySelector('button'));
    redraw();
    expect(plate(root)).toBeNull();
  });

  it('a new game never shows it, however much planet time it then earns', async () => {
    const { tab, root, redraw } = inBrowser(initialState(5)).open();
    await click([...root.querySelectorAll('button')].find((b) => text(b) === 'Begin'));
    redraw();
    await click([...root.querySelectorAll('button')].find((b) => text(b) === 'Skip'));
    redraw();
    expect(plate(root)).toBeNull();
    // Planet time spread over the state: hours of play are slow to reach.
    tab.importText(tab.exportText().replace('"planetTime":{}', `"planetTime":{"Sun":${50 * H}}`));
    redraw();
    expect(tab.state.value.planetTime.Sun).toBe(50 * H);
    expect(plate(root)).toBeNull();
  });

  it('a new game started over a carried save never shows it', async () => {
    const { tab, root, redraw } = inBrowser(carriedSave()).open();
    expect(tab.clearSave()).toBe(true);
    redraw();
    await click([...root.querySelectorAll('button')].find((b) => text(b) === 'Begin'));
    redraw();
    await click([...root.querySelectorAll('button')].find((b) => text(b) === 'Skip'));
    redraw();
    expect(plate(root)).toBeNull();
  });
});

describe('the carried plate’s achievements (spec 08, The built save’s deeds)', () => {
  /** The lines `root`'s plate shows, its control aside. */
  const lines = (root: Element) => [...plate(root)!.querySelectorAll('p:not(.carried-actions)')].map(text);

  it('an imported save shows its planets’ lines and its achievements’ lines once, never again after a reload', async () => {
    const { b, open } = inBrowser(apply(hived(), { type: 'seeOpening', at: 0 }));
    const first = open();
    expect(first.tab.importText(BUILT_V30)).toBe(true);
    first.redraw();
    await click([...first.root.querySelectorAll('button')].find((el) => text(el) === 'Skip'));
    first.redraw();
    // The fixture: 12 swarms and five planets unsealed, `stonesMade` 0, no vow fulfilled, the Abyss uncrossed.
    expect(lines(first.root)).toEqual(['♄ Saturn · level 7', '☉ Sun · level 11', '☽ Moon · level 12', 'Examen · breathers ×1.05', 'Apertum · expansion ×1.05']);
    await click(plate(first.root)?.querySelector('button'));
    first.redraw();
    expect(plate(first.root)).toBeNull();
    expect([first.tab.state.value.carried, first.tab.state.value.carriedDeeds]).toEqual(['seen', 'seen']);
    first.tab.page.pagehide();
    b.pass(1_000);
    expect(plate(open().root)).toBeNull();
  });

  it('a save that already saw chunk 07’s plate shows only its achievements’ lines', () => {
    const seen: GameState = { ...carriedSave(), carried: 'seen', deeds: { swarms: 0, abyssCrossed: true, stonesMade: 2, unsealed: [], vowsFulfilled: ['Wards'], shellsFallen: ['Mars'] }, carriedDeeds: 'owed' };
    const { root } = inBrowser(seen).open();
    expect(lines(root)).toEqual(['Votum · wax ×1.05', 'Transitus · hatching ×1.05', 'Opus · deposits ×1.05']);
  });

  it('a new game never shows them', async () => {
    const { tab, root, redraw } = inBrowser(initialState(5)).open();
    await click([...root.querySelectorAll('button')].find((el) => text(el) === 'Begin'));
    redraw();
    await click([...root.querySelectorAll('button')].find((el) => text(el) === 'Skip'));
    redraw();
    expect(tab.state.value.carriedDeeds).toBe('never');
    expect(plate(root)).toBeNull();
  });
});
