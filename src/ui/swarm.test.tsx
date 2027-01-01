// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'preact';
import { signal, type ReadonlySignal } from '@preact/signals';
import { App, type View } from './App';
import { sheet } from './swarm-sheet.test-helper';
import { browser } from './tab.test-helper';
import { acted } from '../engine/cadence.test-helper';
import { lastCell, lastHeart, withSecond } from '../engine/ground.test-helper';
import { wholeLadder, advanceTo, initialState, type Action, type GameState } from '../engine/engine';

// What is past early access's end (#630) is tested as it will be.
wholeLadder();

const MIN = 60_000;

/** The App drawn for a live state and dispatch into a fresh container, its view and selection its own. */
function draw(state: ReadonlySignal<GameState>, dispatch: (a: Action) => void, now: () => number) {
  const root = document.createElement('div');
  document.body.append(root);
  const view = signal<View>('hive');
  const selected = signal<string | null>(null);
  const redraw = () =>
    render(
      <App state={state} dispatch={dispatch} now={now} view={view} selected={selected} saves={{ exportText: () => '', importText: () => true, clearSave: () => {} }} />,
      root,
    );
  redraw();
  return { root, redraw, view, selected };
}

/** A game in a fake browser, the Opening seen and a Writing habit (h1), drawn; `reload` opens the same save in a new tab. */
function inBrowser(state: GameState) {
  const b = browser(acted(advanceTo(state, 0), { type: 'seeOpening', at: 0 }, { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 }));
  const open = () => {
    const tab = b.open();
    const drawn = draw(tab.state, tab.dispatch, b.now);
    return {
      ...drawn,
      tab,
      /** Moves the clock on `ms` and redraws. */
      pass(ms: number) {
        b.pass(ms);
        tab.frame(b.now());
        drawn.redraw();
      },
      /** Begins a 25-minute focus session on h1, as Begin focus does from that plan, and redraws. */
      begin() {
        tab.dispatch({ type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 25, at: b.now() });
        drawn.redraw();
      },
      /** Taps the Tree's cell named `name`, and redraws. */
      async tap(name: string) {
        const cell = drawn.root.querySelector(`.tree-cell[aria-label="${name}"]`);
        if (!cell) throw new Error(`no cell ${name}`);
        cell.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        await Promise.resolve();
        drawn.redraw();
      },
      /** Taps the Tree's path `path` (by letter), and redraws. */
      /** Clicks the button named `name` (its text or label), and redraws. */
      async click(name: string) {
        const button = buttonNamed(drawn.root, name);
        if (!button) throw new Error(`no button ${name}`);
        button.click();
        await Promise.resolve();
        drawn.redraw();
      },
    };
  };
  return { b, open };
}

const text = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, ' ').trim();
const buttonNamed = (root: Element, name: string) =>
  [...root.querySelectorAll('button')].find((b) => text(b) === name || b.getAttribute('aria-label') === name) as HTMLButtonElement | undefined;
/** The Tree's cells drawn open, by name. */
const openCells = (root: Element) => [...root.querySelectorAll('.tree-cell[data-open="true"]')].map((c) => c.getAttribute('aria-label'));
/** The readout under the Tree: its lines and its button. */
const reading = (root: Element) => [...root.querySelectorAll('.tree-readout p, .tree-readout .choose')].map((p) => text(p));

/** Lilith's fall played through the screen: a 10-minute session on h1 in which it falls in the first second, then `Tend`. */
async function afterTheFall(app: ReturnType<ReturnType<typeof inBrowser>['open']>) {
  app.begin();
  app.pass(10 * MIN);
  await app.click('End');
  await app.click('Tend');
}

/** `afterTheFall`, then the hive swarmed to the shell marked. */
async function swarmedOn(app: ReturnType<ReturnType<typeof inBrowser>['open']>) {
  await afterTheFall(app);
  app.tab.dispatch({ type: 'swarm', at: app.tab.state.value.clock! });
  app.redraw();
}

/** The next hive at the Tree's foot: its shell, its Hero, its bounty and its vow, each over its word. */
const next = (root: Element) => [...root.querySelectorAll('.next-hive > p')].map((p) => text(p.querySelector('b')));

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = '';
});

/** The Grimoire's pages listed, and the hollows its story page has. */
const pages = (root: Element) => [...root.querySelectorAll('.grimoire-index button')].map((b) => text(b));
const hollows = (root: Element) => [...root.querySelectorAll('.hollow-cell')].map((b) => b.getAttribute('aria-label'));

describe('the fall, announced (#400)', () => {
  it('is said on the map, the strip and the session’s line, and the report leads with it', async () => {
    const app = inBrowser(lastHeart()).open();
    app.begin();
    // Lilith falls in the first second; the session runs on.
    app.pass(2 * MIN);
    expect(app.tab.state.value.session.mode).toBe('focus');
    // The map's line holds the fall, the heart's mark beside it.
    expect(app.root.querySelector('.named')?.getAttribute('data-named')).toBe('fallen');
    expect(text(app.root.querySelector('.named'))).toBe('Galleria is banished');
    expect(app.root.querySelector('.named .fall-mark')).not.toBeNull();
    // The strip says so under the plan, the plan kept: the hive plays on toward the shell's completion.
    expect(text(app.root.querySelector('.session-bar .fell'))).toBe('Galleria is banished · plays on to its every cell');
    expect(text(app.root.querySelector('.session-bar .plan'))).toBe('☽ Writing · 25 min');
    // The session's line marks the moment, near its start, and says it.
    const fall = app.root.querySelector<HTMLElement>('.session-line .fall');
    expect(parseFloat(fall!.style.getPropertyValue('--at'))).toBeLessThan(0.01);
    expect(app.root.querySelector('.session-line .meter')?.getAttribute('aria-valuetext')).toContain('heart taken 1 min in');
    // The report leads with the fall; it offers no Swarm.
    await app.click('End');
    expect(text(app.root.querySelector('.report-line'))).toBe('Galleria banished · 1 min in');
    expect([...app.root.querySelectorAll('.report-actions button')].map(text)).toEqual(['Tend']);
  });

  it('with another hive at rest, hands the session to it, letting go of a cell selected, and the report tells both halves (#602)', async () => {
    const app = inBrowser(withSecond(lastHeart(), 'gamaliel')).open();
    app.selected.value = '8,0';
    app.redraw();
    app.begin();
    app.pass(2 * MIN);
    expect(app.tab.state.value.session.mode).toBe('focus');
    expect(app.root.querySelector('svg.map')!.getAttribute('data-shell')).toBe('gamaliel');
    expect(app.selected.value).toBeNull();
    expect(text(app.root.querySelector('.session-bar .fell'))).toBe('Galleria is banished · now at Braula');
    await app.click('End');
    const lines = [...app.root.querySelectorAll('.report-line')].map(text);
    expect(lines[0]).toBe('Galleria banished · 1 min in');
    const over = lines.findIndex((l) => l?.startsWith('Braula · took over'));
    expect(over).toBeGreaterThan(lines.indexOf('Royal jelly · +30 · bounty'));
    expect([...app.root.querySelectorAll('.report-actions button')].map(text)).toEqual(['Tend']);
  });

  it('keeps the strip’s line in a later session on a fallen shell, with no fall on its line', async () => {
    const app = inBrowser(lastHeart()).open();
    await afterTheFall(app);
    // In tending the line leads to the Tree, where the swarm is (#577).
    expect(text(app.root.querySelector('.named'))).toBe('Galleria is banishedTo the crossroads');
    await app.click('To the crossroads');
    expect(app.view.value).toBe('crossroads');
    await app.click('The hive at Galleria, playing');
    app.begin();
    app.pass(MIN);
    expect(text(app.root.querySelector('.session-bar .fell'))).toBe('Galleria is banished · plays on to its every cell');
    expect(app.root.querySelector('.session-line .fall')).toBeNull();
    await app.click('End');
    expect([...app.root.querySelectorAll('.report-actions button')].map(text)).toEqual(['Tend']);
  });
});

describe('the Swarm control (spec 06, Between shells)', () => {
  it('is absent on a fresh game and after a session with no fall, and so is the Tree', async () => {
    const app = inBrowser(initialState(5)).open();
    expect(buttonNamed(app.root, 'Swarm')).toBeUndefined();
    app.begin();
    app.pass(10 * MIN);
    await app.click('End');
    await app.click('Tend');
    expect(buttonNamed(app.root, 'Swarm')).toBeUndefined();
    expect(app.root.querySelector('.swarm-foot')).toBeNull();
    expect(buttonNamed(app.root, 'Crossroads')).toBeUndefined();
  });

  it('stands at the foot of the Tree after the first fall, by the next hive, and waits in focus', async () => {
    const app = inBrowser(lastCell()).open();
    await swarmedOn(app);
    // Nowhere on the map's view: not in the panel, nor in the session bar (#577).
    expect(buttonNamed(app.root, 'Swarm')).toBeUndefined();
    await app.click('Crossroads');
    expect(app.root.querySelector('.crossroads-page')!.nextElementSibling!.classList.contains('swarm-foot')).toBe(true); // Outside what scrolls.
    expect(buttonNamed(app.root, 'Swarm')?.disabled).toBe(false);
    expect(next(app.root)).toEqual(['Acherontia', 'none', '120 royal jelly', 'none', 'none']);
    // This hive's shell is over it, and on the small Tree, where the next is ringed (#650).
    expect(text(app.root.querySelector('.road-name'))).toBe('Braula');
    expect(app.root.querySelector('.small-tree [data-small-at]')!.getAttribute('data-small-at')).toBe('gamaliel');
    expect(app.root.querySelector('.small-tree .next')!.getAttribute('data-small-next')).toBe('samael');
    app.begin();
    expect(buttonNamed(app.root, 'Swarm')?.disabled).toBe(true);
  });

  it('from a shell that still stands, confirms on a sheet that names where it flies and what is left unearned: a fresh Gamaliel while it is the highest open', async () => {
    const app = inBrowser(lastCell()).open();
    await swarmedOn(app);
    await app.click('Crossroads');
    const seed = app.tab.state.value.map.seed;
    expect(text(app.root.querySelector('.swarm-foot .swarm'))).toBe('Swarm');
    await app.click('Swarm');
    expect(sheet(app.root)).toMatchObject({ head: 'Swarm to a fresh Braula', jelly: null, earned: [], left: ['Braula banished: 60 royal jelly'] });
    expect(sheet(app.root)!.from).toMatch(/^Braula still stands, after /);
    await app.click('Stay');
    expect(sheet(app.root)).toBeNull();
    expect(app.tab.state.value.map.seed).toBe(seed);
    await app.click('Swarm');
    await app.click('Swarm to a fresh Braula');
    expect(app.tab.state.value.ladder.shell).toBe('gamaliel');
    expect(app.tab.state.value.map.seed).not.toBe(seed);
    expect(app.view.value).toBe('hive');
    // It has gone nowhere new, so Hekate's sigil doesn't pass.
    expect(app.root.querySelector('.passage')).toBeNull();
  });

  it('from a fallen shell, tells what the hive earned and what its last cells would still pay, the Goal naming where to', async () => {
    // A Queen power is had, so the swarm is what is next (#688).
    const app = inBrowser({ ...lastHeart(), queen: { ...lastHeart().queen, Venus: 1 } }).open();
    await afterTheFall(app);
    expect(text(app.root.querySelector('.goal .value'))).toBe('Swarm to Braula');
    // The way there is honey while the swarm waits, and on no shell that stands (#648).
    const ready = () => app.root.querySelector('.crossroads-mark')!.hasAttribute('data-ready');
    expect(ready()).toBe(true);
    await app.click('Crossroads');
    expect(app.root.querySelector('.swarm-foot .swarm')!.hasAttribute('data-fell')).toBe(true);
    const jelly = app.tab.state.value.jelly.toNumber();
    await app.click('Swarm');
    expect(sheet(app.root)).toMatchObject({ head: 'Swarm to Braula', from: 'Galleria is banished, after 10 min', jelly: '30 royal jelly earned', earned: ['Galleria banished: 30 royal jelly'], left: ['Its last cell: 15 royal jelly'] });
    await app.click('Swarm to Braula');
    expect(app.tab.state.value.ladder.shell).toBe('gamaliel');
    // Hekate's sigil passes over the screen, and goes at a press (`Passage.tsx`).
    expect(text(app.root.querySelector('.passage'))).toBe('Braula');
    app.root.querySelector<HTMLButtonElement>('.passage')!.click();
    app.redraw();
    expect(app.root.querySelector('.passage')).toBeNull();
    expect(ready()).toBe(false);
    // Paid as it was earned: the swarm pays nothing.
    expect(app.tab.state.value.jelly.toNumber()).toBe(jelly);
  });

  it('tells what is told at the next hollow first, then lets Hekate’s sigil pass over its map', async () => {
    const app = inBrowser({ ...lastHeart(), told: lastHeart().told.filter((id) => id !== 'gamaliel-before') }).open();
    await afterTheFall(app);
    for (const name of ['Crossroads', 'Swarm', 'Swarm to Braula']) await app.click(name);
    expect([app.root.querySelector('.story') !== null, app.root.querySelector('.passage')]).toEqual([true, null]);
    await app.click('Continue');
    expect([app.root.querySelector('.story'), text(app.root.querySelector('.passage')), app.root.querySelector('svg.map') !== null]).toEqual([null, 'Braula', true]);
  });

  it('brings the crossroads and the hollows into the Grimoire', async () => {
    const app = inBrowser(lastCell()).open();
    await swarmedOn(app);
    await app.click('Grimoire');
    expect(pages(app.root)).toEqual(expect.arrayContaining(['The crossroads', 'The hollows']));
    await app.click('The hollows');
    expect(hollows(app.root)).toEqual(['Galleria', 'Braula']);
  });

});

describe('the Tree (spec 06, Between shells)', () => {
  it('draws the shells, the one attempted marked, the marked one where the hive goes when the shell falls, and reads each tapped', async () => {
    const app = inBrowser(lastCell()).open();
    await swarmedOn(app);
    await app.click('Crossroads');
    await app.click('The Oak choose the next hollow');
    // The eleven spheres: the Gate is the door under them, and the numbered shells are not on it (#557, #534).
    expect(openCells(app.root)).toEqual(['Galleria', 'Braula']);
    expect(app.root.querySelectorAll('.tree-cell')).toHaveLength(11);
    // Each freed differs by a rim, and the snake has come as far as they go, read from the defeats alone (#534).
    expect([...app.root.querySelectorAll('.tree-cell[data-freed]')].map((c) => c.getAttribute('aria-label'))).toEqual(['Galleria']);
    expect(app.root.querySelectorAll('.climber')).toHaveLength(1);
    expect(app.root.querySelector('.tree-beyond')).toBeNull();
    expect(app.root.querySelector('.tree-cell[data-here="true"]')?.getAttribute('aria-label')).toBe('Braula');
    // The hive stands on its shell, and nowhere else (#648).
    expect([...app.root.querySelectorAll('.tree .here')].map((h) => h.getAttribute('data-hive-at'))).toEqual(['gamaliel']);
    await app.tap('Acherontia');
    // Samael opens with Gamaliel's fall: the mark follows the highest open there.
    expect(app.root.querySelector('.tree-cell[data-marked="true"]')?.getAttribute('aria-label')).toBe('Acherontia');
    expect(reading(app.root)).toEqual(['Acherontia', 'the death’s-head moth', 'not yet open · bounty 120 royal jelly', 'Marked']);
    await app.tap('Braula');
    expect(reading(app.root)).toEqual(['Braula', 'the bee louse · here now', 'not yet banished · bounty 60 royal jelly', 'Mark']);
    await app.tap('Galleria');
    expect(reading(app.root)).toEqual(['Galleria', 'the wax moth', 'banished 1 · bounty 8 royal jelly', 'Mark']);
    // One past the next is undiscovered: there, with no name or sigil, saying what opens it, and it can't be marked (#563).
    expect([...app.root.querySelectorAll('.tree-cell[data-known="false"]')]).toHaveLength(8);
    expect(app.root.querySelector('.tree-cell[data-known="false"] .sigil')).toBeNull();
    await app.tap('Undiscovered, the fifth hollow');
    expect(reading(app.root)).toEqual(['Undiscovered', 'not met yet', 'opens once Acherontia is banished', 'Mark']);
    await app.tap('Undiscovered, the twelfth hollow');
    expect(reading(app.root)).toEqual(['Undiscovered', 'not met yet', 'opens once the hollows before it are freed', 'Mark']);
    expect(buttonNamed(app.root, 'Mark it')?.disabled).toBe(true);
    // One line round the one chosen, over every cell.
    expect([...app.root.querySelectorAll('.tree-ring.chosen')].map((r) => r.getAttribute('data-ring'))).toEqual(['thaumiel']);
  });

  it('marks a shell, which the Tree’s foot names, keeps it across a reload, and always has one marked', async () => {
    const { b, open } = inBrowser(lastCell());
    const app = open();
    await swarmedOn(app);
    await app.click('Crossroads');
    await app.click('The Oak choose the next hollow');
    await app.tap('Galleria');
    await app.click('Mark Galleria');
    expect(app.tab.state.value.mark).toBe('lilith');
    expect(app.root.querySelector('.tree-cell[data-marked="true"]')?.getAttribute('aria-label')).toBe('Galleria');
    expect(reading(app.root)[3]).toBe('Marked');
    app.tab.page.pagehide();
    b.pass(1_000);
    const again = open();
    expect(again.tab.state.value.mark).toBe('lilith');
    await again.click('Crossroads');
    await again.click('The Oak choose the next hollow');
    expect(next(again.root)[0]).toBe('Galleria');
    // Pressed again it stays marked: another is marked in its place.
    await again.tap('Galleria');
    await again.click('Marked Galleria');
    expect(again.tab.state.value.mark).toBe('lilith');
    await again.tap('Acherontia');
    await again.click('Mark Acherontia');
    expect(again.tab.state.value.mark).toBe('highest');
  });
});

describe('past Gha’agsheblah (spec 08, Choronzon and the supernal shells)', () => {
  /** Gha'agsheblah's last cell, with every shell below it fallen once. */
  const onGhagsheblah = (): GameState => {
    const s = lastCell('ghagsheblah');
    const below = ['lilith', 'gamaliel', 'samael', 'aarab-zaraq', 'thagirion', 'golachab'] as const;
    return { ...s, ladder: { ...s.ladder, defeats: below.map((shell) => ({ shell, vow: 0, credited: 0 })) } };
  };

  it('swarms to Choronzon after Gha’agsheblah’s fall, the Goal naming its heart, the Tree it and the Grimoire its page', async () => {
    const app = inBrowser(onGhagsheblah()).open();
    await swarmedOn(app);
    expect(app.root.querySelector('svg.map')!.getAttribute('data-shell')).toBe('choronzon');
    expect(text(app.root.querySelector('.goal .value'))).toBe('Banish Nosema');
    await app.click('Crossroads');
    await app.click('The Oak choose the next hollow');
    await app.tap('Nosema');
    expect(reading(app.root)).toEqual(["Nosema", "the spore · here now", 'not yet banished · bounty 11520 royal jelly', 'Mark']);
    await app.click('Grimoire');
    await app.click('The hollows');
    expect(hollows(app.root)).toContain('Nosema');
    expect(hollows(app.root)).not.toContain('Varroa');
    const page = text(app.root.querySelector('.grimoire-page'));
    expect(page).toContain('The Ninth Gate: Fermentation');
    expect(page).toContain('It scatters the beeline: none can be drawn here.');
  });
});

describe('past Thaumiel (spec 08, Numbered shells)', () => {
  /** Thaumiel's last cell, with every shell below it fallen once. */
  const onThaumiel = (): GameState => {
    const s = lastCell('thaumiel');
    const below = ['lilith', 'gamaliel', 'samael', 'aarab-zaraq', 'thagirion', 'golachab', 'ghagsheblah', 'choronzon', 'satariel', 'ghagiel'] as const;
    return { ...s, ladder: { ...s.ladder, defeats: below.map((shell) => ({ shell, vow: 0, credited: 0 })) } };
  };

  it('swarms to Hollow 11 after Thaumiel’s fall, the Goal naming its heart, the Tree it and the Grimoire the hollows past it', async () => {
    const app = inBrowser(onThaumiel()).open();
    await swarmedOn(app);
    expect(app.root.querySelector('svg.map')!.getAttribute('data-shell')).toBe('shell-11');
    expect(text(app.root.querySelector('.goal .value'))).toBe('Banish Hollow 11');
    await app.click('Crossroads');
    await app.click('The Oak choose the next hollow');
    // 30 × 2^11.
    expect(app.root.querySelectorAll('.tree-cell[data-freed]')).toHaveLength(11);
    await app.click('Hollow 11, past Vespa');
    expect(reading(app.root)).toEqual(['Hollow 11', 'past the last name · here now', 'not yet banished · bounty 61440 royal jelly', 'Mark']);
    await app.click('Grimoire');
    await app.click('The crossroads');
    expect(text(app.root.querySelector('.grimoire-page'))).toContain('Past Vespa the hollows go on by number');
  });

  it('keeps a way back past the Tree from a shell marked on it: a button under the figure for the highest numbered open', async () => {
    const s = lastCell('shell-12');
    const below = ['lilith', 'gamaliel', 'samael', 'aarab-zaraq', 'thagirion', 'golachab', 'ghagsheblah', 'choronzon', 'satariel', 'ghagiel', 'thaumiel', 'shell-11'] as const;
    const app = inBrowser({ ...s, ladder: { ...s.ladder, defeats: below.map((shell) => ({ shell, vow: 0, credited: 0 })) } }).open();
    await swarmedOn(app);
    await app.click('Crossroads');
    await app.click('The Oak choose the next hollow');
    await app.tap('Vespa');
    await app.click('Mark Vespa');
    expect(app.tab.state.value.mark).toBe('thaumiel');
    // 30 × 2^14: the one after the shell attempted, which its fall opens.
    await app.click('Hollow 13, past Vespa');
    expect(reading(app.root).slice(0, 3)).toEqual(['Hollow 13', 'past the last name · here now', 'not yet banished · bounty 245760 royal jelly']);
    await app.click('Mark Hollow 13');
    expect(app.tab.state.value.mark).toBe('shell-13');
  });
});
