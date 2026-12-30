// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'preact';
import { nextLine } from './Buildings';
import { capitalise } from './words';
import { rowReads } from './mark-rows.test-helper';
import { signal, type ReadonlySignal } from '@preact/signals';
import { App, type View } from './App';
import { BEGUN } from './panel-play.test-helper';
import { browser } from './tab.test-helper';
import { acted } from '../engine/cadence.test-helper';
import { advanceTo, initialState, leverReadout, shellOf, type Action, type GameState } from '../engine/engine';
import { fmt } from '../engine/num';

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
    // The game's own heading, for a screen reader's list of them.
    .replace(/<h1[^>]*>Mindhive<\/h1>/, '')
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

describe('the Opening (spec 10, The story)', () => {
  it('does not come back after a reload', async () => {
    const { b, open } = inBrowser(advanceTo(initialState(5), 0));
    const first = open();
    await click(buttonNamed(first.root, 'Begin'));
    first.redraw();
    expect(opening(first.root)).not.toBeNull();
    await click(buttonNamed(first.root, 'Skip'));
    first.redraw();
    expect(opening(first.root)).toBeNull();
    expect(buttons(first.root)).toContain('Begin focus');
    first.tab.page.pagehide();
    b.pass(1_000);
    const again = open();
    expect(opening(again.root)).toBeNull();
    expect(again.root.querySelector('svg.map')).not.toBeNull();
  });
});

/** The same hive with its first session behind it, the whole screen there (#668). */
const begun = (): GameState => ({ ...seen(), history: BEGUN });

describe('the first screens (philosophy, Disclosure; #668)', () => {
  const stage = (root: Element) => root.querySelector('.screen')!.getAttribute('data-stage');
  const groups = (root: Element) => [...root.querySelectorAll('.panel > section')].map((s) => s.getAttribute('aria-label'));
  /** What keeps its room and isn't seen before the first session, by first-hive.css. */
  const css = readFileSync(join(import.meta.dirname, 'first-hive.css'), 'utf8');

  it('open on the map, the Goal, the Settings, Begin focus and the card by it, ringed', () => {
    const { root } = draw(signal(seen()), () => {});
    expect(stage(root)).toBe('first');
    expect(css).toContain(".screen[data-stage='first'] :is(.ledgers, .watch, .map-tools, .session-line, .map-foot[data-blank]),");
    for (const unseen of ['.ledgers', '.watch', '.map-tools', '.session-line', '.map-foot[data-blank]']) root.querySelector(unseen)!.remove();
    expect(groups(root)).toEqual([]);
    expect(root.querySelector('.screen')!.getAttribute('data-next')).toBe('focus');
    expect(root.querySelector('.column')!.firstElementChild!.getAttribute('data-card')).toBe('focus');
    root.querySelector('svg.map')!.remove();
    expect(lines(root)).toEqual(['Goal · Pass the Gate', 'Begin focus', 'Start a focus session', 'Press Begin focus, choose a planet and a length, then go and do your work. The bees take ground and make honey while you’re away, even with this page closed.']);
    expect(buttons(root)).toEqual(['Settings', 'Begin focus']);
  });

  it('add the bees and the honey in the first session, and the Buildings with their card from its end, in the panel’s order', () => {
    const playing = acted(seen(), { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: 0 });
    const during = draw(signal(playing), () => {}).root;
    expect([stage(during), groups(during), during.querySelector('[data-card]')]).toEqual(['playing', ['Bees', 'Honey'], null]);
    const after = draw(signal(acted(playing, { type: 'endFocus', at: 60_000 }, { type: 'dismiss', at: 60_000 })), () => {}).root;
    expect([stage(after), groups(after)]).toEqual(['all', ['Bees', 'Honey', 'Buildings']]);
    expect(after.querySelector('.panel > section[aria-label="Buildings"] + [data-card="tend"]')).not.toBeNull();
    expect(after.querySelector('.screen')!.getAttribute('data-next')).toBe('tend');
  });
});

describe('the screen from the first session’s end (spec 03, Disclosure)', () => {
  it('holds the map, Propylaia, the front, the honey, the Goal, Begin focus, the Bees, the Honey, the Buildings and the aim (spec 09, The panel; #305; #368)', () => {
    const { root } = draw(signal(begun()), () => {});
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
    root.querySelector('.map-foot')!.remove();
    expect(lines(root)).toEqual(['Honey · 540 · +2.1/s', 'Bees · 36 · +0.1/min', "Goal · Pass the Gate", 'Hive', 'Almanac', 'Grimoire', 'Begin focus']);
    // And the ways to the profile (#690) and the Settings (#543).
    expect(buttons(root)).toEqual(['Hive', 'Almanac', 'Grimoire', 'Profile', 'Settings', 'Begin focus']);
  });

  it('holds nine things, philosophy’s seven, the buildings and the honey whole, and nothing else (philosophy, Disclosure; #346, #477)', () => {
    const { root } = draw(signal(begun()), () => {});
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
    for (const later of ['Planets', 'Story']) expect(root.querySelector(`[aria-label="${later}"]`), later).toBeNull();
    expect(root.querySelector('[data-unrest], [data-slot="jelly"]')).toBeNull();
    // The top strip holds the honey, the bee count, the Goal, the ways to the profile and the Settings and the session's control, and nothing else (#368, #543, #690).
    expect([...root.querySelectorAll('.top > *, .top .standing > *')].map((e) => e.className)).toEqual(['visually-hidden', 'standing', 'ledgers', 'goal', 'views', 'profile-open', 'settings-open', 'session-bar']);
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

  it('shows at once for an imported save with history', async () => {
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
    await click(almanacButton(root));
    redraw();
    expect(root.querySelector('[aria-label="Almanac"]')).not.toBeNull();
  });
});
