// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'preact';
import { signal, type ReadonlySignal } from '@preact/signals';
import { App, type View } from './App';
import { browser } from './tab.test-helper';
import { acted } from '../engine/cadence.test-helper';
import { advanceTo, initialState, shellOf, type Action, type GameState } from '../engine/engine';

/** The Opening's words as spec 03 sets them, line for line. */
const OPENING = [
  'Mindhive',
  'A hive that grows while you work.',
  'Begin a focus session and go to your work. The bees take ground,',
  'make honey and fight the shell beside them.',
  'Between sessions the hive is still, and you decide what it does next.',
  'Step away for a breather and it works harder.',
  'Begin',
];

/** Draws the App for a live state and dispatch into a fresh container. */
function draw(state: ReadonlySignal<GameState>, dispatch: (a: Action) => void, now = () => 0) {
  const root = document.createElement('div');
  document.body.append(root);
  const redraw = () =>
    render(
      <App
        state={state}
        dispatch={dispatch}
        now={now}
        view={signal<View>('hive')}
        selected={signal<string | null>(null)}
        saves={{ exportText: () => '', importText: () => true, clearSave: () => {} }}
      />,
      root,
    );
  redraw();
  return { root, redraw };
}

/** A tab in a fake browser, drawn: `reload` opens the same save in a new tab. */
function inBrowser(seed: GameState) {
  const b = browser(seed);
  const open = () => {
    const tab = b.open();
    return { tab, ...draw(tab.state, tab.dispatch, b.now) };
  };
  return { b, open };
}

/** Rendered text, line breaks and block ends as newlines. */
const lines = (el: Element) =>
  el.innerHTML
    .replace(/<br\s*\/?>|<\/(h1|h2|p|button|label)>/g, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&#39;|&#x27;/g, "'")
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

const opening = (root: Element) => root.querySelector('[aria-label="Opening"]');
const buttons = (root: Element) => [...root.querySelectorAll('button')].map((b) => b.getAttribute('aria-label') ?? b.textContent?.trim());
const click = async (el: Element | null | undefined) => {
  if (!el) throw new Error('no such control');
  el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  await Promise.resolve();
};
const buttonNamed = (root: Element, name: string) => [...root.querySelectorAll('button')].find((b) => b.textContent?.trim() === name);
const seen = (s: GameState = initialState(5)) => acted(advanceTo(s, 0), { type: 'seeOpening', at: 0 });

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = '';
});

describe('the Opening (spec 03, Disclosure)', () => {
  it('shows on a new game in place of the screen, in the spec’s words, with one Begin button', () => {
    const { root } = draw(signal(initialState(5)), () => {});
    expect(lines(opening(root)!)).toEqual(OPENING);
    expect(buttons(root)).toEqual(['Begin']);
    expect(root.querySelector('svg.map')).toBeNull();
  });

  it('is left by Begin, which starts no session, and does not come back after a reload', async () => {
    const { b, open } = inBrowser(advanceTo(initialState(5), 0));
    const first = open();
    await click(buttonNamed(first.root, 'Begin'));
    first.redraw();
    expect(opening(first.root)).toBeNull();
    expect(first.tab.state.value.session.mode).toBe('tending');
    expect(buttons(first.root)).toContain('Begin focus');
    first.tab.page.pagehide();
    b.pass(1_000);
    const again = open();
    expect(opening(again.root)).toBeNull();
    expect(again.root.querySelector('svg.map')).not.toBeNull();
  });
});

describe('the first screen (spec 03, Disclosure)', () => {
  it('holds the map, Propylaia, the front, the honey, the Goal, Begin focus, the orders, the buildings and strength (spec 04, Settled; #305; spec 05, #343)', () => {
    const { root } = draw(signal(seen()), () => {});
    const map = root.querySelector('svg.map')!;
    // The map: the Heart, its first ground, its bees; and Propylaia's ground and her heart, in her hue.
    expect(shellOf(seen()).name).toBe('Propylaia');
    expect(map.querySelector('.heart')).not.toBeNull();
    expect(map.querySelectorAll('.cell.held').length).toBeGreaterThan(0);
    expect(map.querySelector('.bees')).not.toBeNull();
    expect(map.querySelectorAll('.cell.shell').length).toBeGreaterThan(0);
    expect(map.querySelector('.shell-heart')).not.toBeNull();
    expect(root.querySelector('[data-shell]')?.getAttribute('data-shell')).toBe('propylaia');
    expect(root.querySelector('[data-shell]')?.getAttribute('style')).toContain('--shell: #d4808c');
    // The map's own line under it: Fit (#298).
    expect([...root.querySelectorAll('.map-tools > *')].map((e) => e.textContent?.trim())).toEqual(['Fit']);
    // Outside the map: the honey, the bees line and the front's word (the map's and the front's), the Goal, Begin focus, the orders under
    // their head with their controls (#322), the buildings: the allowance's point is free, the next on sale for 700 honey on
    // Propylaia, and strength: the 160 honey a new game starts with affords a level, 50 on Propylaia (#343). Nothing else.
    // 12 bees: 2 builders, and of the 10 left round(40% × 10) = 4 soldiers striking 4 × 1/s, 6 workers; four held cells of room 4 = 16.
    map.remove();
    root.querySelector('.map-tools')?.remove();
    expect(lines(root)).toEqual([
      'Begin focus',
      'Honey · 160 · +0.6/s',
      'Bees · 12 · 6 workers · 2 builders · 4 soldiers',
      'Holding',
      'Place a comb on a deposit',
      'Orders',
      'Soldiers · 40% · 4 · strike 2.8/s',
      '−',
      '+',
      'No more soldiers than the front can use',
      'Workers · 6 · room 16',
      'Builders · 2 · room 4',
      '−',
      '+',
      'Builders hatched to · all its room',
      '−',
      '+',
      'all its room',
      'Push · wide · striking depth 2',
      'wide',
      'deposits',
      'heart',
      'Rally · none',
      'Buildings',
      'nursery · 1 point',
      'lodge · 1 point',
      'armoury · 1 point',
      'comb · 1 point',
      // The allowance readout and its point's priced button share a line.
      'Allowance · 0 of 1700 honey',
      'Strength',
      'Foragers · 0 · honey +5% · 0.6 → 0.63/s50 honey',
      '5 · 660 honey',
      'All · 2 · 125 honey',
      'Craft · 0 · building +5% · 2 → 2.1/s50 honey',
      '5 · 660 honey',
      'All · 2 · 125 honey',
      'Stingers · 0 · strike +5% · 2.8 → 2.94/s50 honey',
      '5 · 660 honey',
      'All · 2 · 125 honey',
      'Brood · 0 · hatching +5% · 12 → 12.6/h50 honey',
      '5 · 660 honey',
      'All · 2 · 125 honey',
    ]);
    expect(buttons(root)).toEqual([
      'Begin focus',
      'Fewer soldiers',
      'More soldiers',
      'Fewer builders',
      'More builders',
      'Hatch fewer builders',
      'Hatch more builders',
      'all its room',
      'wide',
      'deposits',
      'heart',
      'nursery · 1 point',
      'lodge · 1 point',
      'armoury · 1 point',
      'comb · 1 point',
      'Allowance point, 700 honey',
      'Foragers, next level, 50 honey',
      'Foragers, next 5 levels, 660 honey',
      'Foragers, all the honey covers, 2 levels, 125 honey',
      'Craft, next level, 50 honey',
      'Craft, next 5 levels, 660 honey',
      'Craft, all the honey covers, 2 levels, 125 honey',
      'Stingers, next level, 50 honey',
      'Stingers, next 5 levels, 660 honey',
      'Stingers, all the honey covers, 2 levels, 125 honey',
      'Brood, next level, 50 honey',
      'Brood, next 5 levels, 660 honey',
      'Brood, all the honey covers, 2 levels, 125 honey',
    ]);
    expect(root.querySelector('input[type="checkbox"]')).not.toBeNull();
  });

  it('holds nine things, philosophy’s seven, the buildings and strength, and nothing else (philosophy, Disclosure; #346)', () => {
    const { root } = draw(signal(seen()), () => {});
    const map = root.querySelector('svg.map')!;
    const nine = {
      map: map.querySelector('.heart') !== null && map.querySelector('.bees') !== null,
      propylaia: map.querySelector('.shell-heart') !== null && root.querySelector('[data-shell="propylaia"]') !== null,
      front: root.querySelector('[data-slot="front"]')?.textContent === 'Holding',
      honey: root.querySelector('[data-slot="honey"]')?.textContent?.startsWith('Honey') === true,
      goal: root.querySelector('.goal')?.textContent === 'Place a comb on a deposit',
      orders: root.querySelector('[aria-label="Orders"]') !== null,
      beginFocus: buttonNamed(root, 'Begin focus') !== undefined,
      buildings: root.querySelector('[aria-label="Buildings"]') !== null,
      strength: root.querySelector('[aria-label="Strength"]') !== null,
    };
    expect(Object.values(nine).filter(Boolean)).toHaveLength(9);
    // The tending panel holds those three sections and nothing more; no later control, view, row or line is there yet.
    expect([...root.querySelectorAll('.panel > section')].map((s) => s.getAttribute('aria-label'))).toEqual(['Orders', 'Buildings', 'Strength']);
    for (const later of ['Wax', 'Champions', 'Build-up order', 'New bees', 'Planets', 'Views', 'Hekate']) expect(root.querySelector(`[aria-label="${later}"]`), later).toBeNull();
    expect(root.querySelector('[aria-label="Inspector"]')?.getAttribute('data-empty')).toBe('true');
    expect(root.querySelector('.swarm-row')).toBeNull();
  });

  it('sets the Goal line under the ledger', () => {
    const { root } = draw(signal(seen()), () => {});
    const goal = root.querySelector('.goal')!;
    // A comb is affordable from the first screen, so the Goal asks for one before Propylaia's heart.
    expect(goal.textContent).toBe('Place a comb on a deposit');
    expect(goal.previousElementSibling?.classList.contains('ledgers')).toBe(true);
  });
});

describe('the Almanac’s disclosure', () => {
  const almanacButton = (root: Element) => buttonNamed(root, 'Almanac');

  it('waits for the first session to end, not for a habit', () => {
    const habited = acted(seen(), { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 });
    expect(almanacButton(draw(signal(habited), () => {}).root)).toBeUndefined();
    const ended = acted(habited, { type: 'beginFocus', habit: 'h1', minutes: null, at: 0 }, { type: 'endFocus', at: 60_000 }, { type: 'dismiss', at: 60_000 });
    expect(almanacButton(draw(signal(ended), () => {}).root)).toBeDefined();
  });

  it('shows at once for an imported save with history, and the save controls with it', async () => {
    const history = acted(seen(), { type: 'beginFocus', habit: null, minutes: null, at: 0 }, { type: 'endFocus', at: 60_000 }, { type: 'dismiss', at: 60_000 }).history;
    const imported: GameState = { ...seen(), history };
    const view = signal<View>('hive');
    const root = document.createElement('div');
    document.body.append(root);
    const redraw = () =>
      render(
        <App state={signal(imported)} dispatch={() => {}} now={() => 0} view={view} selected={signal(null)} saves={{ exportText: () => '', importText: () => true, clearSave: () => {} }} />,
        root,
      );
    redraw();
    expect(root.querySelector('details.save')).toBeNull();
    await click(almanacButton(root));
    redraw();
    expect(root.querySelector('[aria-label="Almanac"]')).not.toBeNull();
    expect(root.querySelector('.almanac details.save')).not.toBeNull();
  });
});
