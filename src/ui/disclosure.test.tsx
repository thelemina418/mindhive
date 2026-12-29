// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'preact';
import { nextLine } from './Buildings';
import { capitalise } from './words';
import { rowReads } from './mark-rows.test-helper';
import { signal, type ReadonlySignal } from '@preact/signals';
import { App, type View } from './App';
import { browser } from './tab.test-helper';
import { acted } from '../engine/cadence.test-helper';
import { advanceTo, initialState, leverReadout, shellOf, type Action, type GameState } from '../engine/engine';
import { fmt } from '../engine/num';

/** The Opening's words as spec 03 sets them, line for line. */
const OPENING = [
  'Mindhive',
  'A hive that grows while you work.',
  'Begin a focus session and go to your work. The bees take ground,',
  'make honey and fight the hollow beside them.',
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
  it('holds the map, Propylaia, the front, the honey, the Goal, Begin focus, the Bees, the Honey, the Buildings and the aim (spec 09, The panel; #305; #368)', () => {
    const { root } = draw(signal(seen()), () => {});
    const map = root.querySelector('svg.map')!;
    // The map: the Heart, its first ground, its bees; and Propylaia's ground and its heart, in its hue.
    expect(shellOf(seen()).name).toBe('The Gate');
    expect(map.querySelector('.heart')).not.toBeNull();
    expect(map.querySelectorAll('.cell.held').length).toBeGreaterThan(0);
    expect(map.querySelector('.bees')).not.toBeNull();
    expect(map.querySelectorAll('.cell.shell').length).toBeGreaterThan(0);
    expect(map.querySelector('.shell-heart')).not.toBeNull();
    expect(root.querySelector('[data-shell]')?.getAttribute('data-shell')).toBe('propylaia');
    expect(root.querySelector('[data-shell]')?.getAttribute('style')).toContain('--shell: #5063ca');
    // The map's own line under it: Keys (#524) and Fit (#298).
    expect([...root.querySelectorAll('.map-tools > *')].map((e) => e.textContent?.trim())).toEqual(['Keys', 'Fit']);
    // Outside the map: the honey and the bee count (the top strip's), the Goal, Begin focus, then the panel's groups under
    // their captions with their controls (#368, #477): Bees, Honey and Buildings; and over the map the aim and the front's word (#504, #556). Nothing else.
    // 36 bees, every one a worker, on four held cells of 4 places: 20 crowd them. The 540 honey a new game starts with
    // covers every building's first level, or two levels of one.
    // Along the map's foot, the session's line (#370): empty, and with no plan yet, ruled for no length.
    const line = root.querySelector('.session-line')!;
    expect([line.getAttribute('data-mode'), line.textContent]).toEqual(['tending', 'Session']);
    const watch = root.querySelector('.watch')!;
    expect(watch.querySelector('.stands')!.textContent).toBe('Holding');
    expect([...watch.querySelectorAll('select')].map((e) => e.getAttribute('aria-label')?.split(' · ')[0])).toEqual(['Aim']);
    watch.remove();
    map.remove();
    root.querySelector('.map-tools')?.remove();
    line.remove();
    // The groups are rows of marks and bars (ADR 0025): each row as its name reads it, and each control by its name.
    const groups = ['Bees', 'Honey', 'Buildings'].map((name) => root.querySelector(`.panel > [aria-label="${name}"]`)!);
    expect(groups.map((g) => g.querySelector('.section-head')?.textContent)).toEqual(['Bees', 'Honey', 'Buildings']);
    expect(groups[0]!.querySelector('.mix')?.getAttribute('aria-label')).toBe('Bees · 36 · workers 36');
    // The honey whole, and a row for the one yield Propylaia's ground has, no deposit of it held: no comb, so no control.
    expect(groups[1]!.querySelector('.honey-bar')?.getAttribute('aria-label')).toBe('Honey · 2.1/s · kept 2.1/s · with the ground full 1.6/s · 20 crowding');
    expect([...groups[1]!.querySelectorAll('.lever-row')].map((r) => r.textContent)).toEqual(['Deposits ×4 · none held']);
    expect(groups.flatMap((g) => rowReads(g))).toEqual(['Workers · 36 · 16 places · 20 crowding', 'Nurses · 0 · room 0 · wanted All', 'Builders · 0 · room 0 · wanted All', 'Soldiers · 0 · room 0 · wanted All']);
    // Each building's next level leads, with what it gains; how many of its caste are wanted, and when, wait behind the caste's count.
    const raise = leverReadout(seen()).map((r) => `Raise the ${capitalise(r.kind)} a level, ${fmt(r.price)} honey · ${nextLine(r)}`);
    const caste = (name: string) => `${name} · 0 · room 0 · wanted All`;
    expect(groups.flatMap((g) => [...g.querySelectorAll('button, input')].map((c) => c.getAttribute('aria-label') ?? c.textContent?.trim()))).toEqual([
      raise[0],
      caste('Nurses'),
      raise[1],
      caste('Builders'),
      raise[2],
      caste('Soldiers'),
      raise[3],
    ]);
    for (const g of groups) g.remove();
    // The card reads the Heart until a cell is inspected (#573).
    const heart = ['Heart', 'the hive’s · depth 0', 'Hatching10.8/h', 'Honey 0.52/sBeesPlacesCrowdingWorkers4/45'];
    expect(lines(root)).toEqual(['Honey · 540 · +2.1/s', 'Bees · 36 · +0.1/min', "Goal · Pass the Gate", 'Begin focus', ...heart]);
    // And the gear, the way to the Settings (#543).
    expect(buttons(root)).toEqual(['Settings', 'Begin focus']);
  });

  it('holds nine things, philosophy’s seven, the buildings and the honey whole, and nothing else (philosophy, Disclosure; #346, #477)', () => {
    const { root } = draw(signal(seen()), () => {});
    const map = root.querySelector('svg.map')!;
    const nine = {
      map: map.querySelector('.heart') !== null && map.querySelector('.bees') !== null,
      propylaia: map.querySelector('.shell-heart') !== null && root.querySelector('[data-shell="propylaia"]') !== null,
      front: root.querySelector('[data-slot="front"]')?.textContent === 'Holding',
      honey: root.querySelector('[data-slot="honey"]')?.textContent?.startsWith('Honey') === true,
      goal: root.querySelector('.goal .value')?.textContent === "Pass the Gate",
      // The orders are the mix of castes, and the aim.
      orders: root.querySelector('[aria-label="Bees"]') !== null && root.querySelector('.watch .aim select')?.getAttribute('aria-label')?.startsWith('Aim ·') === true,
      beginFocus: buttonNamed(root, 'Begin focus') !== undefined,
      buildings: root.querySelector('[aria-label="Buildings"]') !== null,
      honeyWhole: root.querySelector('[aria-label="Honey"] .honey-bar') !== null,
    };
    expect(Object.values(nine).filter(Boolean)).toHaveLength(9);
    // The tending panel holds those four groups and nothing more; no later control, screen, row or line is there yet.
    expect([...root.querySelectorAll('.panel > section')].map((s) => s.getAttribute('aria-label'))).toEqual(['Bees', 'Honey', 'Buildings']);
    for (const later of ['Planets', 'Screens', 'Hekate']) expect(root.querySelector(`[aria-label="${later}"]`), later).toBeNull();
    expect(root.querySelector('[data-unrest], [data-slot="jelly"]')).toBeNull();
    // The top strip holds the honey, the bee count, the Goal, the way to the Settings and the session's control, and nothing else (#368, #543).
    expect([...root.querySelectorAll('.top > *, .top .standing > *')].map((e) => e.className)).toEqual(['standing', 'ledgers', 'goal', 'settings-open', 'session-bar']);
    expect(root.querySelector('[aria-label="Inspector"]')?.getAttribute('data-rest')).toBe('true');
    expect(root.querySelector('.swarm-row')).toBeNull();
  });

  it('sets the Goal line after the ledger, on the top strip', () => {
    const { root } = draw(signal(seen()), () => {});
    const goal = root.querySelector('.goal')!;
    // No deposit is held on the first screen, so the Goal names Propylaia's heart (spec 06, The first Goal).
    expect(goal.querySelector('.value')?.textContent).toBe("Pass the Gate");
    expect(goal.previousElementSibling?.classList.contains('ledgers')).toBe(true);
  });
});

describe('the Almanac’s disclosure', () => {
  const almanacButton = (root: Element) => buttonNamed(root, 'Almanac');

  it('waits for the first session to end, not for a habit', () => {
    const habited = acted(seen(), { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 });
    expect(almanacButton(draw(signal(habited), () => {}).root)).toBeUndefined();
    const ended = acted(habited, { type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: null, at: 0 }, { type: 'endFocus', at: 60_000 }, { type: 'dismiss', at: 60_000 });
    expect(almanacButton(draw(signal(ended), () => {}).root)).toBeDefined();
  });

  it('shows at once for an imported save with history, and the save controls with it', async () => {
    const history = acted(seen(), { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: 0 }, { type: 'endFocus', at: 60_000 }, { type: 'dismiss', at: 60_000 }).history;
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
