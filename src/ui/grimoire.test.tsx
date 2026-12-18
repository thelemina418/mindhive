// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'preact';
import { signal, type ReadonlySignal } from '@preact/signals';
import { App, type View } from './App';
import { ENTRIES } from './Grimoire';
import { OPENING } from './Opening';
import { browser } from './tab.test-helper';
import { acted } from '../engine/cadence.test-helper';
import { advanceTo, CONCEPTS, initialState, type Action, type GameState } from '../engine/engine';

/** Draws the App for a live state and dispatch into a fresh container, on the Grimoire's view when asked. */
function draw(state: ReadonlySignal<GameState>, dispatch: (a: Action) => void, now = () => 0, view = signal<View>('hive')) {
  const root = document.createElement('div');
  document.body.append(root);
  const redraw = () =>
    render(
      <App
        state={state}
        dispatch={dispatch}
        now={now}
        view={view}
        selected={signal<string | null>(null)}
        saves={{ exportText: () => '', importText: () => true, clearSave: () => {} }}
      />,
      root,
    );
  redraw();
  return { root, redraw, view };
}

const buttonNamed = (root: Element, name: string) => [...root.querySelectorAll('button')].find((b) => b.textContent?.trim() === name);
const click = async (el: Element | null | undefined) => {
  if (!el) throw new Error('no such control');
  el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  await Promise.resolve();
};
/** Whether the Grimoire's view button carries the unseen dot. */
const dotted = (root: Element) => buttonNamed(root, 'Grimoire')?.hasAttribute('data-unseen');
/** The entries listed, by title. */
const titles = (root: Element) => [...root.querySelectorAll('.grimoire-list button')].map((b) => b.textContent?.trim());

/** A new game (seed 5), the Opening seen, with its first session (a minute untimed, on no habit) ended and its report closed. */
const afterFirstSession = () => {
  const begun = acted(advanceTo(initialState(5), 0), { type: 'seeOpening', at: 0 }, { type: 'beginFocus', habit: null, minutes: null, at: 0 });
  return acted(advanceTo(begun, 60_000), { type: 'endFocus', at: 60_000 }, { type: 'dismiss', at: 60_000 });
};

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = '';
});

describe('the Grimoire (spec 03, Grimoire)', () => {
  it('appears with the Almanac, after the first session', () => {
    const begun = acted(advanceTo(initialState(5), 0), { type: 'seeOpening', at: 0 });
    expect(buttonNamed(draw(signal(begun), () => {}).root, 'Grimoire')).toBeUndefined();
    const { root } = draw(signal(afterFirstSession()), () => {});
    expect(buttonNamed(root, 'Almanac')).toBeDefined();
    expect(buttonNamed(root, 'Grimoire')).toBeDefined();
  });

  it('lists the Opening first, then the map’s plate, then each entry that has appeared, in order', async () => {
    const { root, redraw } = draw(signal(afterFirstSession()), () => {});
    await click(buttonNamed(root, 'Grimoire'));
    redraw();
    // The allowance's point is free from the start, and the 160 honey a new game starts with covers a strength level (88, #343), so the buildings' and strength's entries have appeared too.
    expect(titles(root)).toEqual(['The Opening', 'The map', 'Heart', 'Bee', 'Caste', 'Order', 'Push', 'Front', 'Honey', 'Building', 'Nursery', 'Lodge', 'Armoury', 'Comb', 'Placement', 'Site', 'Deployment', 'Allowance', 'Strength', 'Foragers', 'Craft', 'Brood', 'Stingers', 'Shell', 'Propylaia', 'Focus session']);
  });

  it('marks unread entries and the view with one quiet dot, cleared as each is read, across a reload', async () => {
    const b = browser(afterFirstSession());
    const tab = b.open();
    const first = draw(tab.state, tab.dispatch, b.now);
    expect(dotted(first.root)).toBe(true);
    await click(buttonNamed(first.root, 'Grimoire'));
    first.redraw();
    // The Opening was read before the first screen, and the map's plate is a key, never marked.
    expect(first.root.querySelectorAll('.grimoire-list button[data-unseen]').length).toBe(titles(first.root).length - 2);
    await click(buttonNamed(first.root, 'Heart'));
    first.redraw();
    expect(first.root.querySelector('.grimoire-entry h3')?.textContent).toBe('Heart');
    expect(buttonNamed(first.root, 'Heart')?.hasAttribute('data-unseen')).toBe(false);
    expect(dotted(first.root)).toBe(true);

    // A reload keeps what was read, and the dot for what was not.
    tab.page.pagehide();
    const again = b.open();
    const second = draw(again.state, again.dispatch, b.now, signal<View>('grimoire'));
    expect(dotted(second.root)).toBe(true);
    expect(buttonNamed(second.root, 'Heart')?.hasAttribute('data-unseen')).toBe(false);
    for (const title of ['Bee', 'Caste', 'Order', 'Push', 'Front', 'Honey', 'Building', 'Nursery', 'Lodge', 'Armoury', 'Comb', 'Placement', 'Site', 'Deployment', 'Allowance', 'Strength', 'Foragers', 'Craft', 'Brood', 'Stingers', 'Shell', 'Propylaia', 'Focus session']) {
      await click(buttonNamed(second.root, title));
      second.redraw();
    }
    expect(dotted(second.root)).toBe(false);
    again.page.pagehide();
    expect(dotted(draw(b.open().state, () => {}).root)).toBe(false);
  });
});

describe('the Grimoire’s words', () => {
  const words = (text: string) => text.split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w));

  it('gives every concept an entry of at most 80 words', () => {
    for (const concept of CONCEPTS) {
      const { title, body } = ENTRIES[concept];
      expect(title.length, concept).toBeGreaterThan(0);
      expect(words(body.join(' ')).length, concept).toBeLessThanOrEqual(80);
    }
  });

  it('gives the Opening its own words, and Propylaia and Lilith one line each', () => {
    expect(ENTRIES.Opening.body).toEqual(OPENING.map((lines) => lines.join(' ')));
    expect(ENTRIES.Propylaia.body).toEqual(['Averse to no sphere']);
    expect(ENTRIES.Lilith.body).toEqual(['Averse to Malkuth']);
  });

  it('gives strength one price curve and each kind the 5% a level adds to its rate (TUNING.strength, #343)', () => {
    expect(ENTRIES.Strength.body.join(' ')).toContain('Each level of a kind adds 5% of its base effect, and each costs more than the last: 50 honey for a kind’s first on Propylaia, 88 on Lilith, each next ×1.5 the one before.');
    expect(ENTRIES.Foragers.body.join(' ')).toContain('Each level adds 5% to the honey every worker makes');
    expect(ENTRIES.Craft.body.join(' ')).toContain('Each level adds 5% to every builder’s work');
    expect(ENTRIES.Brood.body.join(' ')).toContain('Each level adds 5% to the hatching');
    expect(ENTRIES.Stingers.body.join(' ')).toContain('Each level adds 5% to every soldier’s strike');
  });
});

describe('the plate “The map” (#307)', () => {
  it('shows every mark the map draws, in the shell’s own hue', async () => {
    const { root, redraw } = draw(signal(afterFirstSession()), () => {}, () => 0, signal<View>('grimoire'));
    await click(buttonNamed(root, 'The map'));
    redraw();
    const plate = root.querySelector<HTMLElement>('.map-key')!;
    expect(root.querySelector('.grimoire-entry h3')?.textContent).toBe('The map');
    expect(plate.getAttribute('style')).toContain('--shell: #5063ca');
    expect([...plate.querySelectorAll('h4')].map((h) => h.textContent)).toEqual(['Ground', 'Levels', 'Deposits', 'Hearts', 'Walls', 'Elites', 'The front', 'Buildings · level 1 · 2 · 3', 'Sites', 'Bees · 1 · 10 · 100', 'Singled out']);
    expect(plate.querySelectorAll('.pip').length).toBe(1 + 2 + 3);
    expect(plate.querySelectorAll('.drop').length).toBe(2 + 3 + 3);
    expect(plate.querySelectorAll('.building:not(.site)')).toHaveLength(6);
    expect(plate.querySelectorAll('.building.site')).toHaveLength(7);
    expect(plate.querySelectorAll('[data-building], [data-site], [data-elite], [data-rally]')).toHaveLength(0);
    expect(plate.querySelectorAll('.walls')).toHaveLength(4);
    expect(plate.querySelector('.bite')).not.toBeNull();
    for (const kind of ['stout', 'close', 'mending']) expect(plate.querySelector(`.elite.${kind}`), kind).not.toBeNull();
    expect(plate.querySelectorAll('.traces')).toHaveLength(2);
    expect(plate.querySelector('.rally')).not.toBeNull();
    expect(plate.querySelector('.husk .dart')).not.toBeNull();
    for (const caste of ['worker', 'builder', 'soldier', 'nurse']) for (const tier of [1, 10, 100]) expect(plate.querySelector(`.bee.${caste}.t${tier}`), `${caste} ${tier}`).not.toBeNull();
    expect(plate.querySelectorAll('.bee.champion')).toHaveLength(2);
    expect(plate.querySelector('.bee.harrier')).not.toBeNull();
    expect(plate.querySelector('.shell-heart:not(.fallen)')).not.toBeNull();
    expect(plate.querySelector('.shell-heart.fallen')).not.toBeNull();
    expect(plate.querySelector('.alarm')!.querySelectorAll('.tick.reached')).toHaveLength(6);
    expect(plate.querySelector('.pencil')).not.toBeNull();
    expect(plate.querySelector('.picked')).not.toBeNull();
    // The only words drawn in a figure are the map's four numbers.
    expect([...plate.querySelectorAll('svg text')].map((t) => t.textContent?.trim()).sort()).toEqual(['0.70', '0:42', '2/4', '2:40']);
  });
});
