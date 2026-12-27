// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'preact';
import { signal, type ReadonlySignal } from '@preact/signals';
import { App, type View } from './App';
import { browser } from './tab.test-helper';
import { acted } from '../engine/cadence.test-helper';
import { army, lastCell, oneMoreOnShell, unmarked } from '../engine/ground.test-helper';
import { D } from '../engine/num';
import { advanceTo, initialState, type Action, type GameState } from '../engine/engine';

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

/** Lilith a cell from falling with nothing marked and one more cell of the shell's held fast: the hive stays on it after the fall, which is not its completion. */
const staying = (): GameState => army(oneMoreOnShell(unmarked(lastCell()), D(1e12)));

const swarmLine = (root: Element) => text(root.querySelector('.column .swarm-line'));

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = '';
});

describe('the fall, announced (#400)', () => {
  it('with nothing marked, is said on the map, the strip and the session’s line, and the report leads with it', async () => {
    const app = inBrowser(staying()).open();
    app.begin();
    // Lilith falls in the first second; the session runs on.
    app.pass(2 * MIN);
    expect(app.tab.state.value.session.mode).toBe('focus');
    // The map's line holds the fall, the heart's mark beside it.
    expect(app.root.querySelector('.named')?.getAttribute('data-named')).toBe('fallen');
    expect(text(app.root.querySelector('.named'))).toBe('Lilith is banished');
    expect(app.root.querySelector('.named .fall-mark')).not.toBeNull();
    // The strip says so under the plan, the plan kept: the hive plays on toward the shell's completion.
    expect(text(app.root.querySelector('.session-bar .fell'))).toBe('Lilith is banished · plays on to its every cell');
    expect(text(app.root.querySelector('.session-bar .plan'))).toBe('☽ Writing · 25 min');
    // The session's line marks the moment, near its start, and says it.
    const fall = app.root.querySelector<HTMLElement>('.session-line .fall');
    expect(parseFloat(fall!.style.getPropertyValue('--at'))).toBeLessThan(0.01);
    expect(app.root.querySelector('.session-line .meter')?.getAttribute('aria-valuetext')).toContain('heart taken 1 min in');
    // The report leads with the fall; with nothing marked it offers no Swarm.
    await app.click('End');
    expect(text(app.root.querySelector('.report-line'))).toBe('Lilith banished · 1 min in');
    expect([...app.root.querySelectorAll('.report-actions button')].map(text)).toEqual(['Tend']);
  });

  it('with a shell marked, swarms by itself at that moment, mid-session, letting go of a cell selected, and the report tells both halves', async () => {
    const app = inBrowser(lastCell()).open();
    app.selected.value = '8,0';
    app.redraw();
    app.begin();
    app.pass(2 * MIN);
    expect(app.tab.state.value.session.mode).toBe('focus');
    expect(app.root.querySelector('svg.map')!.getAttribute('data-shell')).toBe('gamaliel');
    expect(app.selected.value).toBeNull();
    expect(app.root.querySelector('.session-bar .fell')).toBeNull();
    await app.click('End');
    const lines = [...app.root.querySelectorAll('.report-line')].map(text);
    expect(lines[0]).toBe('Lilith banished · 1 min in');
    expect(lines.some((l) => l?.startsWith('Gamaliel · arrived'))).toBe(true);
    expect(lines.findIndex((l) => l?.startsWith('Gamaliel · arrived'))).toBeGreaterThan(lines.indexOf('Royal jelly · +10 · bounty'));
    expect([...app.root.querySelectorAll('.report-actions button')].map(text)).toEqual(['Tend']);
  });

  it('keeps the strip’s line in a later session on a fallen shell, with no fall on its line', async () => {
    const app = inBrowser(staying()).open();
    await afterTheFall(app);
    expect(text(app.root.querySelector('.named'))).toBe('Lilith is banished');
    app.begin();
    app.pass(MIN);
    expect(text(app.root.querySelector('.session-bar .fell'))).toBe('Lilith is banished · plays on to its every cell');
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
    expect(app.root.querySelector('.swarm-line')).toBeNull();
    expect(buttonNamed(app.root, 'Tree')).toBeUndefined();
  });

  it('appears after the first fall at the foot of the panel with the line saying where the next swarm goes, and is not drawn in focus', async () => {
    const app = inBrowser(lastCell()).open();
    await afterTheFall(app);
    expect(buttonNamed(app.root, 'Swarm')?.disabled).toBe(false);
    expect(swarmLine(app.root)).toBe('Swarms to Samael after Gamaliel');
    // At the foot of the tending panel, under its sections, never in the session bar (#322).
    expect(app.root.querySelector('.column .panel > :last-child .swarm')).not.toBeNull();
    expect(app.root.querySelector('.session-bar .swarm')).toBeNull();
    // In focus the panel's box holds the session view (#370): no Swarm to press.
    app.begin();
    expect(buttonNamed(app.root, 'Swarm')).toBeUndefined();
  });

  it('asks once, in one line naming where it flies, from a shell that still stands, and flies to the highest open: a fresh Gamaliel while it is it', async () => {
    const app = inBrowser(lastCell()).open();
    await afterTheFall(app);
    const seed = app.tab.state.value.map.seed;
    await app.click('Swarm');
    const ask = app.root.querySelector('.column .panel > .swarm-ask')!;
    expect(text(ask.querySelector('.readout'))).toBe('Swarm to a fresh Gamaliel · Gamaliel stands · no bounty');
    expect([...ask.querySelectorAll('button')].map((b) => text(b))).toEqual(['Swarm', 'Stay']);
    await app.click('Stay');
    expect(app.root.querySelector('.swarm-ask')).toBeNull();
    expect(app.tab.state.value.map.seed).toBe(seed);
    await app.click('Swarm');
    await app.click('Swarm');
    expect(app.tab.state.value.ladder.shell).toBe('gamaliel');
    expect(app.tab.state.value.map.seed).not.toBe(seed);
  });

  it('with nothing marked on a fallen shell, asks for a shell: drawn disabled, the line saying so', async () => {
    const app = inBrowser(staying()).open();
    await afterTheFall(app);
    expect(swarmLine(app.root)).toBe('Mark a shell to swarm');
    expect(buttonNamed(app.root, 'Swarm')?.disabled).toBe(true);
    expect(text(app.root.querySelector('.goal .value'))).toBe('Take every cell of Lilith');
  });

  it('brings Swarm, Mark, Ladder and Gamaliel into the Grimoire', async () => {
    const app = inBrowser(lastCell()).open();
    await afterTheFall(app);
    await app.click('Grimoire');
    const titles = [...app.root.querySelectorAll('.grimoire-list button')].map((b) => text(b));
    expect(titles).toEqual(expect.arrayContaining(['Swarm', 'Mark', 'Ladder', 'Gamaliel']));
  });
});

describe('the Tree (spec 06, Between shells)', () => {
  it('draws the shells, the one attempted marked, the marked one where the hive goes when the shell falls, and reads each tapped', async () => {
    const app = inBrowser(lastCell()).open();
    await afterTheFall(app);
    await app.click('Tree');
    // The eleven spheres: neither the threshold nor the numbered shells are on it (#557).
    expect(openCells(app.root)).toEqual(['Lilith', 'Gamaliel']);
    expect(app.root.querySelectorAll('.tree-cell')).toHaveLength(11);
    expect(app.root.querySelector('.tree-beyond')).toBeNull();
    expect(app.root.querySelector('.tree-cell[data-here="true"]')?.getAttribute('aria-label')).toBe('Gamaliel');
    // In honey, and still so inside the line round it once chosen.
    expect([...app.root.querySelectorAll('.tree-cell .here')].map((h) => h.closest('.tree-cell')!.getAttribute('data-tree-cell'))).toEqual(['gamaliel']);
    await app.tap('Gamaliel');
    expect(app.root.querySelector('.tree-ring.chosen .here')).not.toBeNull();
    await app.tap('Samael');
    expect(app.root.querySelector('.tree-ring.chosen .here')).toBeNull();
    // Samael opens with Gamaliel's fall: the mark follows the highest open there.
    expect(app.root.querySelector('.tree-cell[data-marked="true"]')?.getAttribute('aria-label')).toBe('Samael');
    expect(reading(app.root)).toEqual(['Samael', 'averse to Hod', 'not yet open · bounty 120', '', 'Marked']);
    await app.tap('Gamaliel');
    expect(reading(app.root)).toEqual(['Gamaliel', 'averse to Yesod · here now', 'not yet banished · bounty 60', '', 'Mark']);
    await app.tap('Lilith');
    expect(reading(app.root)).toEqual(['Lilith', 'averse to Malkuth', 'banished 1 · bounty 8', 'Malkuth · Regnum · 1 starting cell · the next at 25h', 'Mark']);
    // One past the next is undiscovered: there, with no name or sigil, saying what opens it, and it can't be marked (#563).
    expect([...app.root.querySelectorAll('.tree-cell[data-known="false"]')]).toHaveLength(8);
    expect(app.root.querySelector('.tree-cell[data-known="false"] .sigil')).toBeNull();
    await app.tap('Undiscovered, averse to Netzach');
    expect(reading(app.root)).toEqual(['Undiscovered', 'averse to Netzach', 'opens once Samael is banished', '', 'Mark']);
    await app.tap('Undiscovered, averse to Kether');
    expect(reading(app.root)).toEqual(['Undiscovered', 'averse to Kether', 'opens once the shells before it are banished', '', 'Mark']);
    expect(buttonNamed(app.root, 'Mark it')?.disabled).toBe(true);
    // One line round the one chosen, over every cell.
    expect([...app.root.querySelectorAll('.tree-ring.chosen')].map((r) => r.getAttribute('data-ring'))).toEqual(['thaumiel']);
  });

  it('marks a shell, which the Swarm line names, sets the mark aside in one tap, and keeps it across a reload', async () => {
    const { b, open } = inBrowser(lastCell());
    const app = open();
    await afterTheFall(app);
    await app.click('Tree');
    await app.tap('Lilith');
    await app.click('Mark Lilith');
    expect(app.tab.state.value.mark).toBe('lilith');
    expect(app.root.querySelector('.tree-cell[data-marked="true"]')?.getAttribute('aria-label')).toBe('Lilith');
    expect(reading(app.root)[4]).toBe('Marked');
    app.tab.page.pagehide();
    b.pass(1_000);
    const again = open();
    expect(again.tab.state.value.mark).toBe('lilith');
    await again.click('Hive');
    expect(swarmLine(again.root)).toBe('Swarms to Lilith after Gamaliel');
    await again.click('Tree');
    await again.tap('Lilith');
    await again.click('Marked Lilith, set aside');
    expect(again.tab.state.value.mark).toBe('none');
    await again.click('Hive');
    expect(swarmLine(again.root)).toBe('Stays after Gamaliel');
  });
});

describe('past Gha’agsheblah (spec 08, Choronzon and the supernal shells)', () => {
  /** Gha'agsheblah's last cell, with every shell below it fallen once. */
  const onGhagsheblah = (): GameState => {
    const s = lastCell('ghagsheblah');
    const below = ['lilith', 'gamaliel', 'samael', 'aarab-zaraq', 'thagirion', 'golachab'] as const;
    return { ...s, ladder: { ...s.ladder, defeats: below.map((shell) => ({ shell, vows: {}, credited: 0 })) } };
  };

  it('swarms to Choronzon at Gha’agsheblah’s fall, the Goal naming its heart, the Tree it and the Grimoire its entry', async () => {
    const app = inBrowser(onGhagsheblah()).open();
    app.view.value = 'grimoire';
    app.redraw();
    expect([...app.root.querySelectorAll('.grimoire-list button')].map((b) => text(b))).not.toContain('Choronzon');
    app.view.value = 'hive';
    app.redraw();
    await afterTheFall(app);
    expect(app.root.querySelector('svg.map')!.getAttribute('data-shell')).toBe('choronzon');
    expect(text(app.root.querySelector('.goal .value'))).toBe("Banish Choronzon");
    await app.click('Tree');
    await app.tap('Choronzon');
    expect(reading(app.root)).toEqual(["Choronzon", "averse to Da'ath · here now", 'not yet banished · bounty 11520', '', 'Mark']);
    await app.click('Grimoire');
    const titles = [...app.root.querySelectorAll('.grimoire-list button')].map((b) => text(b));
    expect(titles).toContain('Choronzon');
    expect(titles).not.toContain('Satariel');
    const entry = [...app.root.querySelectorAll('.grimoire-list button')].find((b) => text(b) === 'Choronzon') as HTMLButtonElement;
    entry.click();
    await Promise.resolve();
    app.redraw();
    expect(text(app.root.querySelector('.grimoire'))).toContain("Averse to Da'ath");
    expect(text(app.root.querySelector('.grimoire'))).toContain('Choronzon scatters the beeline');
  });
});

describe('past Thaumiel (spec 08, Numbered shells)', () => {
  /** Thaumiel's last cell, with every shell below it fallen once. */
  const onThaumiel = (): GameState => {
    const s = lastCell('thaumiel');
    const below = ['lilith', 'gamaliel', 'samael', 'aarab-zaraq', 'thagirion', 'golachab', 'ghagsheblah', 'choronzon', 'satariel', 'ghagiel'] as const;
    return { ...s, ladder: { ...s.ladder, defeats: below.map((shell) => ({ shell, vows: {}, credited: 0 })) } };
  };

  it('swarms to Shell 11 at Thaumiel’s fall, the Goal naming its heart, the Tree it and the Grimoire the Numbered shells entry', async () => {
    const app = inBrowser(onThaumiel()).open();
    app.view.value = 'grimoire';
    app.redraw();
    expect([...app.root.querySelectorAll('.grimoire-list button')].map((b) => text(b))).not.toContain('Numbered shells');
    app.view.value = 'hive';
    app.redraw();
    await afterTheFall(app);
    expect(app.root.querySelector('svg.map')!.getAttribute('data-shell')).toBe('shell-11');
    expect(text(app.root.querySelector('.goal .value'))).toBe("Banish Shell 11");
    await app.click('Tree');
    // 30 × 2^11.
    expect(app.root.querySelectorAll('.tree-cell')).toHaveLength(11);
    await app.click('Shell 11, past the Tree');
    expect(reading(app.root)).toEqual(['Shell 11', 'averse to no sphere · here now', 'not yet banished · bounty 61440', '', 'Mark']);
    await app.click('Grimoire');
    const entry = [...app.root.querySelectorAll('.grimoire-list button')].find((b) => text(b) === 'Numbered shells') as HTMLButtonElement;
    entry.click();
    await Promise.resolve();
    app.redraw();
    expect(text(app.root.querySelector('.grimoire'))).toContain('Each shell beyond it is named by its place on the ladder, Shell 11 first');
  });

  it('keeps a way back past the Tree from a shell marked on it: a button under the figure for the highest numbered open', async () => {
    const s = lastCell('shell-12');
    const below = ['lilith', 'gamaliel', 'samael', 'aarab-zaraq', 'thagirion', 'golachab', 'ghagsheblah', 'choronzon', 'satariel', 'ghagiel', 'thaumiel', 'shell-11'] as const;
    const app = inBrowser({ ...s, ladder: { ...s.ladder, defeats: below.map((shell) => ({ shell, vows: {}, credited: 0 })) } }).open();
    await afterTheFall(app);
    await app.click('Tree');
    await app.tap('Thaumiel');
    await app.click('Mark Thaumiel');
    expect(app.tab.state.value.mark).toBe('thaumiel');
    // 30 × 2^14: the one after the shell attempted, which its fall opens.
    await app.click('Shell 13, past the Tree');
    expect(reading(app.root).slice(0, 3)).toEqual(['Shell 13', 'averse to no sphere · here now', 'not yet banished · bounty 245760']);
    await app.click('Mark Shell 13');
    expect(app.tab.state.value.mark).toBe('shell-13');
  });
});
