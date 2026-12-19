// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'preact';
import { rowReads } from './mark-rows.test-helper';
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
  it('holds the map, Propylaia, the front, the honey, the Goal, Begin focus, the orders (Bees and Front), Build and Strength (spec 04, Settled; #305; spec 05, #343; #368)', () => {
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
    expect(root.querySelector('[data-shell]')?.getAttribute('style')).toContain('--shell: #5063ca');
    // The map's own line under it: Fit (#298).
    expect([...root.querySelectorAll('.map-tools > *')].map((e) => e.textContent?.trim())).toEqual(['Fit']);
    // Outside the map: the honey and the bee count (the top strip's), the Goal, Begin focus, then the panel's groups under
    // their captions with their controls (#368): Bees, Front with the front's word, Build: the allowance's point is free,
    // the next on sale for 700 honey on Propylaia, and Strength: the 160 honey a new game starts with affords a level,
    // 50 on Propylaia (#343). Nothing else.
    // 12 bees: 2 builders, and of the 10 left round(40% × 10) = 4 soldiers striking 4 × 1/s, 6 workers; four held cells of room 4 = 16.
    // Along the map's foot, the session's line (#370): empty, and with no plan yet, ruled for no length.
    const line = root.querySelector('.session-line')!;
    expect([line.getAttribute('data-mode'), line.textContent]).toEqual(['tending', 'Session']);
    map.remove();
    root.querySelector('.map-tools')?.remove();
    line.remove();
    // Bees and Front are rows of marks and bars (ADR 0025): each row as its name reads it, and each control by its name.
    const orders = ['Bees', 'Front'].map((name) => root.querySelector(`.panel > [aria-label="${name}"]`)!);
    expect(orders.map((g) => g.querySelector('.section-head')?.textContent)).toEqual(['Bees', 'Front · Holding']);
    expect(orders[0]!.querySelector('.mix')?.getAttribute('aria-label')).toBe('Bees · 12 · soldiers 4, workers 6, builders 2');
    expect(orders.flatMap((g) => rowReads(g))).toEqual(['Soldiers · 40% · 4 · strike 2.8/s · the front can use 38', 'Workers · 6 · room 16', 'Builders · 2 · room 4 · hatched to all its room', 'Aim · wide · striking depth 2']);
    expect(orders.flatMap((g) => [...g.querySelectorAll('button, input')].map((c) => c.getAttribute('aria-label') ?? c.textContent?.trim()))).toEqual([
      'No more soldiers than the front can use',
      'Fewer soldiers',
      'More soldiers',
      'Builders hatched to',
      'Fewer builders',
      'More builders',
      'wide',
      'deposits',
      'heart',
      'rally',
    ]);
    for (const g of orders) g.remove();
    expect(lines(root)).toEqual([
      'Honey · 160 · +0.6/s',
      'Bees · 12 · +0.2/min',
      "Goal · Take Propylaia's heart",
      'Begin focus',
      // The allowance's count beside the caption, then its row: its name and its point's priced button (#384).
      'Build · 0 of 1',
      'Allowance700 honey',
      'nursery · 1 point',
      'lodge · 1 point',
      'armoury · 1 point',
      'comb · 1 point',
      // What a level adds, the same for every kind, beside the caption (#388).
      'Strength · +5% a level',
      // Each kind's readout and what one bee does now and with the next level (#412), the next level's price, then one, five and all the honey covers.
      'Foragers · 0 · +5% · a worker makes 0.1 honey/s → 0.10550 honey1',
      '5',
      'All',
      'Craft · 0 · +5% · a builder builds 1 work/s → 1.0550 honey1',
      '5',
      'All',
      'Stingers · 0 · +5% · a soldier strikes 1 hold/s → 1.0550 honey1',
      '5',
      'All',
      'Brood · 0 · +5% · a nurse adds 12 bees/h → 12.650 honey1',
      '5',
      'All',
    ]);
    expect(buttons(root)).toEqual([
      'Begin focus',
      'Allowance point, 700 honey',
      'nursery · 1 point',
      'lodge · 1 point',
      'armoury · 1 point',
      'comb · 1 point',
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
  });

  it('holds nine things, philosophy’s seven, the buildings and strength, and nothing else (philosophy, Disclosure; #346)', () => {
    const { root } = draw(signal(seen()), () => {});
    const map = root.querySelector('svg.map')!;
    const nine = {
      map: map.querySelector('.heart') !== null && map.querySelector('.bees') !== null,
      propylaia: map.querySelector('.shell-heart') !== null && root.querySelector('[data-shell="propylaia"]') !== null,
      front: root.querySelector('[data-slot="front"]')?.textContent === 'Holding',
      honey: root.querySelector('[data-slot="honey"]')?.textContent?.startsWith('Honey') === true,
      goal: root.querySelector('.goal .value')?.textContent === "Take Propylaia's heart",
      // The orders are the panel's first two groups: the caste mix, and the aim.
      orders: root.querySelector('[aria-label="Bees"]') !== null && root.querySelector('[aria-label="Front"] .aim-row [role="group"]')?.getAttribute('aria-label')?.startsWith('Aim ·') === true,
      beginFocus: buttonNamed(root, 'Begin focus') !== undefined,
      buildings: root.querySelector('[aria-label="Build"]') !== null,
      strength: root.querySelector('[aria-label="Strength"]') !== null,
    };
    expect(Object.values(nine).filter(Boolean)).toHaveLength(9);
    // The tending panel holds those four groups and nothing more; no later control, screen, row or line is there yet.
    expect([...root.querySelectorAll('.panel > section')].map((s) => s.getAttribute('aria-label'))).toEqual(['Bees', 'Front', 'Build', 'Strength']);
    for (const later of ['Build-up order', 'New bees', 'Planets', 'Screens', 'Hekate']) expect(root.querySelector(`[aria-label="${later}"]`), later).toBeNull();
    expect(root.querySelector('.champions, [data-alarm], [data-slot="jelly"]')).toBeNull();
    // The top strip holds the honey, the bee count, the Goal and the session's control, and nothing else (#368).
    expect([...root.querySelectorAll('.top > *, .top .standing > *')].map((e) => e.className)).toEqual(['standing', 'ledgers', 'goal', 'session-bar']);
    expect(root.querySelector('[aria-label="Inspector"]')?.getAttribute('data-empty')).toBe('true');
    expect(root.querySelector('.swarm-row')).toBeNull();
  });

  it('sets the Goal line after the ledger, on the top strip', () => {
    const { root } = draw(signal(seen()), () => {});
    const goal = root.querySelector('.goal')!;
    // No deposit is held on the first screen, so the Goal names Propylaia's heart (spec 06, The first Goal).
    expect(goal.querySelector('.value')?.textContent).toBe("Take Propylaia's heart");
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
