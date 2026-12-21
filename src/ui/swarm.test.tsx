// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'preact';
import { signal, type ReadonlySignal } from '@preact/signals';
import { App, type View } from './App';
import { browser } from './tab.test-helper';
import { acted } from '../engine/cadence.test-helper';
import { lastCell, oneMoreHers, unscouted } from '../engine/ground.test-helper';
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
        tab.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 25, at: b.now() });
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
      async tapPath(path: string) {
        const line = drawn.root.querySelector(`.tree-path[data-path="${path}"]`);
        if (!line) throw new Error(`no path ${path}`);
        line.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        await Promise.resolve();
        drawn.redraw();
      },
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

/** Lilith's fall played through the screen: a 10-minute session on h1 in which she falls in the first second, then `Tend`. */
async function afterTheFall(app: ReturnType<ReturnType<typeof inBrowser>['open']>) {
  app.begin();
  app.pass(10 * MIN);
  await app.click('End');
  await app.click('Tend');
}

/** Lilith a cell from falling with nothing scouted and one more cell of hers held fast: the hive stays on her after the fall, which is not her completion. */
const staying = (): GameState => oneMoreHers(unscouted(lastCell()), D(1e12));

const swarmLine = (root: Element) => text(root.querySelector('.column .swarm-line'));

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = '';
});

describe('the fall, announced (#400)', () => {
  it('with nothing scouted, is said on the map, the strip and the session’s line, and the report leads with it', async () => {
    const app = inBrowser(staying()).open();
    app.begin();
    // Lilith falls in the first second; the session runs on.
    app.pass(2 * MIN);
    expect(app.tab.state.value.session.mode).toBe('focus');
    // The map's line holds the fall, the heart's mark beside it.
    expect(app.root.querySelector('.named')?.getAttribute('data-named')).toBe('fallen');
    expect(text(app.root.querySelector('.named'))).toBe('Lilith’s heart is taken');
    expect(app.root.querySelector('.named .fall-mark')).not.toBeNull();
    // The strip says so under the plan, the plan kept: the hive plays on toward her completion.
    expect(text(app.root.querySelector('.session-bar .fell'))).toBe('Lilith has fallen · plays on to her every cell');
    expect(text(app.root.querySelector('.session-bar .plan'))).toBe('Writing ☽ · 25 min');
    // The session's line marks the moment, near its start, and says it.
    const fall = app.root.querySelector<HTMLElement>('.session-line .fall');
    expect(parseFloat(fall!.style.left)).toBeLessThan(1);
    expect(app.root.querySelector('.session-line .meter')?.getAttribute('aria-valuetext')).toContain('heart taken 1 min in');
    // The report leads with the fall; with nothing scouted it offers no Swarm.
    await app.click('End');
    expect(text(app.root.querySelector('.report-line'))).toBe('Lilith falls · 1 min in');
    expect([...app.root.querySelectorAll('.report-actions button')].map(text)).toEqual(['Tend']);
  });

  it('with a shell scouted, swarms by itself at that moment, mid-session, letting go of a cell selected, and the report tells both halves', async () => {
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
    expect(lines[0]).toBe('Lilith falls · 1 min in');
    expect(lines.some((l) => l?.startsWith('Gamaliel · arrived'))).toBe(true);
    expect(lines.findIndex((l) => l?.startsWith('Gamaliel · arrived'))).toBeGreaterThan(lines.indexOf('Royal jelly · +10 · bounty'));
    expect([...app.root.querySelectorAll('.report-actions button')].map(text)).toEqual(['Tend']);
  });

  it('keeps the strip’s line in a later session on a fallen shell, with no fall on its line', async () => {
    const app = inBrowser(staying()).open();
    await afterTheFall(app);
    expect(text(app.root.querySelector('.named'))).toBe('Lilith’s heart is taken');
    app.begin();
    app.pass(MIN);
    expect(text(app.root.querySelector('.session-bar .fell'))).toBe('Lilith has fallen · plays on to her every cell');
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
    expect(swarmLine(app.root)).toBe('Swarms to Samael when Gamaliel falls');
    // At the foot of the tending panel, under its sections, never in the session bar (#322).
    expect(app.root.querySelector('.column .panel > :last-child .swarm')).not.toBeNull();
    expect(app.root.querySelector('.session-bar .swarm')).toBeNull();
    // In focus the panel's box holds the session view (#370): no Swarm to press.
    app.begin();
    expect(buttonNamed(app.root, 'Swarm')).toBeUndefined();
  });

  it('asks once, in one line naming where it flies, from a shell that still stands, and flies to the highest open: a fresh Gamaliel while she is it', async () => {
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

  it('with nothing scouted on a fallen shell, asks for a shell: drawn disabled, the line saying so', async () => {
    const app = inBrowser(staying()).open();
    await afterTheFall(app);
    expect(swarmLine(app.root)).toBe('Scout a shell to swarm');
    expect(buttonNamed(app.root, 'Swarm')?.disabled).toBe(true);
    expect(text(app.root.querySelector('.goal .value'))).toBe('Take every cell of Lilith');
  });

  it('brings Swarm, Scout, Kit, Ladder and Gamaliel into the Grimoire', async () => {
    const app = inBrowser(lastCell()).open();
    await afterTheFall(app);
    await app.click('Grimoire');
    const titles = [...app.root.querySelectorAll('.grimoire-list button')].map((b) => text(b));
    expect(titles).toEqual(expect.arrayContaining(['Swarm', 'Scout', 'Kit', 'Ladder', 'Gamaliel']));
  });
});

describe('the Tree (spec 06, Between shells)', () => {
  it('draws the shells, the one attempted marked, the scouted one where the hive goes when she falls, and reads each tapped', async () => {
    const app = inBrowser(lastCell()).open();
    await afterTheFall(app);
    await app.click('Tree');
    // A game begun on Lilith, as before Propylaia: Propylaia is open, not fallen (#305).
    expect(openCells(app.root)).toEqual(['Propylaia', 'Lilith', 'Gamaliel']);
    expect(app.root.querySelectorAll('.tree-cell')).toHaveLength(13);
    expect(app.root.querySelector('.tree-cell[data-here="true"]')?.getAttribute('aria-label')).toBe('Gamaliel');
    // Samael opens with Gamaliel's fall: the scout follows the highest open there.
    expect(app.root.querySelector('.tree-cell[data-scouted="true"]')?.getAttribute('aria-label')).toBe('Samael');
    expect(reading(app.root)).toEqual(['Samael · averse to Hod', 'not yet open · bounty 32', 'Hod · Silentium · opens when Samael falls', 'Scouted']);
    await app.tap('Gamaliel');
    expect(reading(app.root)).toEqual(['Gamaliel · averse to Yesod', 'not yet defeated · bounty 18 · here now', 'Yesod · Somnium · opens when Gamaliel falls', 'Scout']);
    await app.tap('Lilith');
    expect(reading(app.root)).toEqual(['Lilith · averse to Malkuth', 'defeated 1 · bounty 3', 'Malkuth · Regnum · 1 starting cell · the next at 25h', 'Scout']);
    await app.tap('Propylaia');
    expect(reading(app.root)).toEqual(['Propylaia · the threshold', 'not yet defeated · bounty 6', 'redeems no sphere', 'Scout']);
    // The paths (spec 06, The paths' virtues): none open before Gamaliel falls, every one faint and read for what opens it.
    expect([...app.root.querySelectorAll('.tree-path')]).toHaveLength(22);
    expect(app.root.querySelectorAll('.tree-path[data-open="true"]')).toHaveLength(0);
    await app.tapPath('tav');
    expect(reading(app.root)).toEqual(['Tav · Yesod to Malkuth', 'opens when Gamaliel falls', "Somnium's picked blessings are also stronger through an attempt's first session", 'Scout']);
    await app.tapPath('teth');
    expect(reading(app.root)).toEqual(['Teth · Chesed to Geburah', "opens when Golachab and Gha'agsheblah fall", "Largitas's bees are soldiers, and strike from the cell taken at once", 'Scout']);
    await app.tapPath('cheth');
    expect(reading(app.root)[1]).toBe('waits for the supernal shells');
    await app.tap('Propylaia');
    expect(reading(app.root)[0]).toBe('Propylaia · the threshold');
    // An unopened shell reads as one, faint, and can't be scouted.
    await app.tap('Thaumiel');
    expect(reading(app.root)).toEqual(['Thaumiel · averse to Kether', 'not yet open · bounty 3570', 'Kether grants no virtue', 'Scout']);
    expect(buttonNamed(app.root, 'Scout Thaumiel')?.disabled).toBe(true);
  });

  it('scouts a shell, which the Swarm line names, sets the scout aside in one tap, and keeps it across a reload', async () => {
    const { b, open } = inBrowser(lastCell());
    const app = open();
    await afterTheFall(app);
    await app.click('Tree');
    await app.tap('Lilith');
    await app.click('Scout Lilith');
    expect(app.tab.state.value.scout).toBe('lilith');
    expect(app.root.querySelector('.tree-cell[data-scouted="true"]')?.getAttribute('aria-label')).toBe('Lilith');
    expect(reading(app.root)[3]).toBe('Scouted');
    app.tab.page.pagehide();
    b.pass(1_000);
    const again = open();
    expect(again.tab.state.value.scout).toBe('lilith');
    await again.click('Hive');
    expect(swarmLine(again.root)).toBe('Swarms to Lilith when Gamaliel falls');
    await again.click('Tree');
    await again.tap('Lilith');
    await again.click('Scouted Lilith, set aside');
    expect(again.tab.state.value.scout).toBe('none');
    await again.click('Hive');
    expect(swarmLine(again.root)).toBe('Stays when Gamaliel falls');
  });

  it('packs the kit, paid from the next attempt’s starting propolis, a kind taken out again', async () => {
    const app = inBrowser(lastCell()).open();
    await afterTheFall(app);
    await app.click('Tree');
    const kit = () => app.root.querySelector('.tree-group[aria-label="Kit"]')!;
    expect(text(kit().querySelector('.tree-kit'))).toBe('0 of 1 propolis · stands beside the Heart on arrival');
    await app.click('Add armoury to the kit');
    expect(app.tab.state.value.kit).toEqual(['armoury']);
    expect(text(kit().querySelector('.tree-kit'))).toBe('1 of 1 propolis · stands beside the Heart on arrival');
    expect([...kit().querySelectorAll('.tree-row .readout')].map(text)).toEqual(['armoury · 1 in the kit']);
    // The one starting point spent: no other kind fits.
    expect(buttonNamed(app.root, 'Add lodge to the kit')?.disabled).toBe(true);
    await app.click('Take armoury out of the kit');
    expect(app.tab.state.value.kit).toEqual([]);
  });
});

describe('past Gha’agsheblah (spec 08, Choronzon and the supernal shells)', () => {
  /** Gha'agsheblah's last cell, with every shell below her fallen once. */
  const onGhagsheblah = (): GameState => {
    const s = lastCell('ghagsheblah');
    const below = ['lilith', 'gamaliel', 'samael', 'aarab-zaraq', 'thagirion', 'golachab'] as const;
    return { ...s, ladder: { ...s.ladder, defeats: below.map((shell) => ({ shell, vows: {}, credited: 0 })) } };
  };

  it('swarms to Choronzon at Gha’agsheblah’s fall, the Goal naming her heart, the Tree her and the Grimoire her entry', async () => {
    const app = inBrowser(onGhagsheblah()).open();
    app.view.value = 'grimoire';
    app.redraw();
    expect([...app.root.querySelectorAll('.grimoire-list button')].map((b) => text(b))).not.toContain('Choronzon');
    app.view.value = 'hive';
    app.redraw();
    await afterTheFall(app);
    expect(app.root.querySelector('svg.map')!.getAttribute('data-shell')).toBe('choronzon');
    expect(text(app.root.querySelector('.goal .value'))).toBe("Take Choronzon's heart");
    await app.click('Tree');
    await app.tap('Choronzon');
    expect(reading(app.root)).toEqual(["Choronzon · averse to Da'ath", 'not yet defeated · bounty 1837 · here now', "Da'ath grants no virtue", 'Scout']);
    await app.click('Grimoire');
    const titles = [...app.root.querySelectorAll('.grimoire-list button')].map((b) => text(b));
    expect(titles).toContain('Choronzon');
    expect(titles).not.toContain('Satariel');
    const entry = [...app.root.querySelectorAll('.grimoire-list button')].find((b) => text(b) === 'Choronzon') as HTMLButtonElement;
    entry.click();
    await Promise.resolve();
    app.redraw();
    expect(text(app.root.querySelector('.grimoire'))).toContain("Averse to Da'ath");
    expect(text(app.root.querySelector('.grimoire'))).toContain('She scatters the beeline');
  });
});

describe('past Thaumiel (spec 08, Numbered shells)', () => {
  /** Thaumiel's last cell, with every shell below her fallen once. */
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
    expect(text(app.root.querySelector('.goal .value'))).toBe("Take Shell 11's heart");
    await app.click('Tree');
    // 10 × 1.8^11 = 6426.8, rounded.
    expect(reading(app.root)).toEqual(['‹Shell 11› · averse to no sphere', 'not yet defeated · bounty 6427 · here now', 'no virtue', 'Scout']);
    expect(app.root.querySelector('.tree-cell[data-tree-cell="numbered"]')?.getAttribute('aria-label')).toBe('Shell 11');
    expect(buttonNamed(app.root, 'Down a numbered shell')?.disabled).toBe(true);
    expect(buttonNamed(app.root, 'Up a numbered shell')?.disabled).toBe(true);
    await app.click('Grimoire');
    const entry = [...app.root.querySelectorAll('.grimoire-list button')].find((b) => text(b) === 'Numbered shells') as HTMLButtonElement;
    entry.click();
    await Promise.resolve();
    app.redraw();
    expect(text(app.root.querySelector('.grimoire'))).toContain('Each shell beyond her is named by its place on the ladder, Shell 11 first');
  });

  it('steps the numbered cell down through the numbered shells defeated, any of them scouted again', async () => {
    const s = lastCell('shell-12');
    const below = ['lilith', 'gamaliel', 'samael', 'aarab-zaraq', 'thagirion', 'golachab', 'ghagsheblah', 'choronzon', 'satariel', 'ghagiel', 'thaumiel', 'shell-11'] as const;
    const app = inBrowser({ ...s, ladder: { ...s.ladder, defeats: below.map((shell) => ({ shell, vows: {}, credited: 0 })) } }).open();
    await afterTheFall(app);
    await app.click('Tree');
    expect(app.root.querySelector('.tree-cell[data-tree-cell="numbered"]')?.getAttribute('aria-label')).toBe('Shell 13');
    // 10 × 1.8^13 = 20822.6, rounded.
    expect(reading(app.root).slice(0, 2)).toEqual(['‹Shell 13› · averse to no sphere', 'not yet defeated · bounty 20823 · here now']);
    expect(buttonNamed(app.root, 'Up a numbered shell')?.disabled).toBe(true);
    await app.click('Down a numbered shell');
    await app.click('Down a numbered shell');
    expect(reading(app.root)[1]).toMatch(/^defeated 1 · bounty /);
    expect(buttonNamed(app.root, 'Down a numbered shell')?.disabled).toBe(true);
    await app.click('Scout Shell 11');
    expect(app.tab.state.value.scout).toBe('shell-11');
    expect(app.root.querySelector('.tree-cell[data-tree-cell="numbered"]')?.getAttribute('data-scouted')).toBe('true');
    // Another cell tapped and the numbered cell tapped again: it still shows the shell it was stepped to.
    await app.tap('Thaumiel');
    await app.tap('Shell 11');
    expect(reading(app.root)[3]).toBe('Scouted');
  });
});
