// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'preact';
import { signal, type ReadonlySignal } from '@preact/signals';
import { App, type View } from './App';
import { browser } from './tab.test-helper';
import { acted } from '../engine/cadence.test-helper';
import { lastCell } from '../engine/ground.test-helper';
import { advanceTo, apply, initialState, type Action, type GameState } from '../engine/engine';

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
  await app.click('Keep tending');
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = '';
});

describe('the fall, announced (#400)', () => {
  it('is said on the map, the strip and the session’s line, the bees settle, and the report leads with it and offers Swarm', async () => {
    const app = inBrowser(lastCell()).open();
    app.begin();
    // Lilith falls in the first second; the session runs on.
    app.pass(2 * MIN);
    expect(app.tab.state.value.session.mode).toBe('focus');
    // The map's line holds the fall, the heart's mark beside it.
    expect(app.root.querySelector('.named')?.getAttribute('data-named')).toBe('fallen');
    expect(text(app.root.querySelector('.named'))).toBe('Lilith’s heart is taken');
    expect(app.root.querySelector('.named .fall-mark')).not.toBeNull();
    // The strip says so under the plan, the plan kept.
    expect(text(app.root.querySelector('.session-bar .fell'))).toBe('Lilith has fallen · swarm when you’re done');
    expect(text(app.root.querySelector('.session-bar .plan'))).toBe('Writing ☽ · 25 min');
    // The session's line marks the moment, near its start, and says it.
    const fall = app.root.querySelector<HTMLElement>('.session-line .fall');
    expect(parseFloat(fall!.style.left)).toBeLessThan(1);
    expect(app.root.querySelector('.session-line .meter')?.getAttribute('aria-valuetext')).toContain('heart taken 1 min in');
    // The bees rest: no work motion.
    expect(app.root.querySelector('.bees [data-motion]')).toBeNull();
    // The report leads with the fall, and offers Swarm first and Keep tending beside it.
    await app.click('End');
    expect(text(app.root.querySelector('.report-line'))).toBe('Lilith falls · 1 min in');
    expect([...app.root.querySelectorAll('.report-actions button')].map(text)).toEqual(['Swarm', 'Keep tending']);
    // The report's own Swarm, not the panel's, drawn disabled under it while the report is owed.
    app.root.querySelector<HTMLButtonElement>('.report-actions button')!.click();
    await Promise.resolve();
    app.redraw();
    expect(app.root.querySelector('.report-modal')).toBeNull();
    expect(app.tab.state.value.session.mode).toBe('tending');
    expect(text(app.root.querySelector('.session-bar'))).toContain('Bivouac');
  });

  it('swarms from the report with a cell selected that the next shell’s map has not: the selection is let go and the report closes', async () => {
    const app = inBrowser(lastCell()).open();
    app.begin();
    app.pass(2 * MIN);
    await app.click('End');
    const before = app.tab.state.value;
    const next = apply(apply(before, { type: 'dismiss', at: 0 }), { type: 'swarm', at: 0 });
    const gone = Object.keys(before.map.cells).find((k) => !(k in next.map.cells))!;
    expect(gone).toBeDefined();
    app.selected.value = gone;
    app.redraw();
    app.root.querySelector<HTMLButtonElement>('.report-actions button')!.click();
    await Promise.resolve();
    app.redraw();
    expect(app.root.querySelector('.report-modal')).toBeNull();
    expect(app.selected.value).toBeNull();
    expect(text(app.root.querySelector('.session-bar'))).toContain('Bivouac');
  });

  it('keeps the strip’s line in a later session, with no fall on its line, and its report offers no Swarm', async () => {
    const app = inBrowser(lastCell()).open();
    await afterTheFall(app);
    expect(text(app.root.querySelector('.named'))).toBe('Lilith’s heart is taken');
    app.begin();
    app.pass(MIN);
    expect(text(app.root.querySelector('.session-bar .fell'))).toBe('Lilith has fallen · swarm when you’re done');
    expect(app.root.querySelector('.session-line .fall')).toBeNull();
    await app.click('End');
    expect([...app.root.querySelectorAll('.report-actions button')].map(text)).toEqual(['Tend']);
  });
});

describe('the Swarm control (spec 06, UI)', () => {
  it('is absent on a fresh game and after a session with no fall', async () => {
    const app = inBrowser(initialState(5)).open();
    expect(buttonNamed(app.root, 'Swarm')).toBeUndefined();
    app.begin();
    app.pass(10 * MIN);
    await app.click('End');
    await app.click('Tend');
    expect(buttonNamed(app.root, 'Swarm')).toBeUndefined();
  });

  it('appears after the first fall, and is not drawn in focus', async () => {
    const app = inBrowser(lastCell()).open();
    await afterTheFall(app);
    expect(buttonNamed(app.root, 'Swarm')?.disabled).toBe(false);
    // At the foot of the tending panel, under its sections, never in the session bar (#322).
    expect(app.root.querySelector('.column .panel > :last-child .swarm')).not.toBeNull();
    expect(app.root.querySelector('.session-bar .swarm')).toBeNull();
    // In focus the panel's box holds the session view (#370): no Swarm to press.
    app.begin();
    expect(buttonNamed(app.root, 'Swarm')).toBeUndefined();
  });

  it('from a fallen shell leads straight to the bivouac: its mode, its action, the faint map and the shells, and no Begin focus', async () => {
    const app = inBrowser(lastCell()).open();
    await afterTheFall(app);
    await app.click('Swarm');
    const bar = app.root.querySelector('.session-bar')!;
    expect(bar.getAttribute('data-mode')).toBe('bivouac');
    expect(text(bar.querySelector('.mode'))).toBe('Bivouac');
    expect([...bar.querySelectorAll('button')].map((b) => text(b))).toEqual(['Take flight']);
    expect(buttonNamed(app.root, 'Begin focus')).toBeUndefined();
    const map = app.root.querySelector('svg.map')!;
    expect(map.classList.contains('faint')).toBe(true);
    expect(map.getAttribute('data-shell')).toBe('gamaliel');
    expect(map.querySelectorAll('.bee')).toHaveLength(0);
    expect(map.querySelector('.shell-heart')).not.toBeNull();
    // A game begun on Lilith, as before Propylaia: Propylaia is open, not fallen (#305).
    expect(openCells(app.root)).toEqual(['Propylaia', 'Lilith', 'Gamaliel']);
    expect(app.root.querySelectorAll('.tree-cell')).toHaveLength(13);
    expect(reading(app.root)).toEqual(['Gamaliel · averse to Yesod', 'not yet defeated · bounty 18', 'Chosen']);
    await app.tap('Lilith');
    expect(reading(app.root)).toEqual(['Lilith · averse to Malkuth', 'defeated 1 · bounty 3', 'Choose']);
    await app.tap('Propylaia');
    expect(reading(app.root)).toEqual(['Propylaia · the threshold', 'not yet defeated · bounty 6', 'Choose']);
    // An unopened shell reads as one, faint, and can't be chosen.
    await app.tap('Thaumiel');
    expect(reading(app.root)).toEqual(['Thaumiel · averse to Kether', 'not yet open · bounty 3570', 'Choose']);
    expect(buttonNamed(app.root, 'Choose Thaumiel')?.disabled).toBe(true);
    expect(text(app.root.querySelector('.goal .value'))).toBe("Take Gamaliel's heart");
  });

  it('reads the faint map’s cells in the Inspector, with nothing to do there', async () => {
    const app = inBrowser(lastCell()).open();
    await afterTheFall(app);
    await app.click('Swarm');
    (app.root.querySelector('[data-cell="8,0"]') as SVGElement).dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await Promise.resolve();
    app.redraw();
    const inspector = app.root.querySelector('.inspector')!;
    expect(text(inspector.querySelector('.inspector-head'))).toBe('Cell');
    expect(text(inspector.querySelector('.inspector-under'))).toBe('Gamaliel’s · depth 14');
    expect(inspector.querySelectorAll('button')).toHaveLength(0);
  });

  it('chooses a shell from the panel, and leaving returns to tending on it', async () => {
    const app = inBrowser(lastCell()).open();
    await afterTheFall(app);
    await app.click('Swarm');
    await app.tap('Lilith');
    await app.click('Choose Lilith');
    expect(app.root.querySelector('svg.map')!.getAttribute('data-shell')).toBe('lilith');
    expect(buttonNamed(app.root, 'Choose Lilith')?.getAttribute('aria-pressed')).toBe('true');
    expect(app.root.querySelector('.tree-cell[data-chosen="true"]')?.getAttribute('aria-label')).toBe('Lilith');
    await app.tap('Gamaliel');
    await app.click('Choose Gamaliel');
    await app.click('Take flight');
    expect(app.root.querySelector('.session-bar')!.getAttribute('data-mode')).toBe('tending');
    const map = app.root.querySelector('svg.map')!;
    expect(map.classList.contains('faint')).toBe(false);
    expect(map.getAttribute('data-shell')).toBe('gamaliel');
    expect(map.querySelectorAll('.bee').length).toBeGreaterThan(0);
    expect(buttonNamed(app.root, 'Begin focus')).toBeDefined();
    // No honey yet, so no buildings panel: the comb's line waits for it, and the Goal names her heart (#305).
    expect(text(app.root.querySelector('.goal .value'))).toBe("Take Gamaliel's heart");
  });

  it('asks once, in one line, from a shell that still stands', async () => {
    const app = inBrowser(lastCell()).open();
    await afterTheFall(app);
    await app.click('Swarm');
    await app.click('Take flight');
    await app.click('Swarm');
    const ask = app.root.querySelector('.column .panel > .swarm-ask')!;
    expect(text(ask.querySelector('.readout'))).toBe('Swarm · Gamaliel stands · no bounty');
    expect([...ask.querySelectorAll('button')].map((b) => text(b))).toEqual(['Swarm', 'Stay']);
    await app.click('Stay');
    expect(app.root.querySelector('.swarm-ask')).toBeNull();
    expect(app.tab.state.value.bivouac).toBeNull();
    await app.click('Swarm');
    await app.click('Swarm');
    expect(app.tab.state.value.bivouac).toEqual({ shell: 'gamaliel', vows: [] });
  });

  it('returns to the bivouac on a reload', async () => {
    const { b, open } = inBrowser(lastCell());
    const first = open();
    await afterTheFall(first);
    await first.click('Swarm');
    await first.tap('Lilith');
    await first.click('Choose Lilith');
    first.tab.page.pagehide();
    b.pass(1_000);
    const again = open();
    expect(again.root.querySelector('.session-bar')!.getAttribute('data-mode')).toBe('bivouac');
    expect(again.root.querySelector('svg.map')!.getAttribute('data-shell')).toBe('lilith');
  });

  it('brings Swarm, Bivouac, Ladder and Gamaliel into the Grimoire', async () => {
    const app = inBrowser(lastCell()).open();
    await afterTheFall(app);
    await app.click('Swarm');
    await app.click('Grimoire');
    const titles = [...app.root.querySelectorAll('.grimoire-list button')].map((b) => text(b));
    expect(titles).toEqual(expect.arrayContaining(['Swarm', 'Bivouac', 'Ladder', 'Gamaliel']));
  });
});

describe('past Gha’agsheblah (spec 08, Choronzon and the supernal shells)', () => {
  /** Gha'agsheblah's last cell, with every shell below her fallen once. */
  const onGhagsheblah = (): GameState => {
    const s = lastCell('ghagsheblah');
    const below = ['lilith', 'gamaliel', 'samael', 'aarab-zaraq', 'thagirion', 'golachab'] as const;
    return { ...s, ladder: { ...s.ladder, defeats: below.map((shell) => ({ shell, vows: [], credited: 0 })) } };
  };

  it('offers Choronzon in the bivouac after Gha’agsheblah’s fall, the Goal naming her heart and the Grimoire her entry', async () => {
    const app = inBrowser(onGhagsheblah()).open();
    app.view.value = 'grimoire';
    app.redraw();
    expect([...app.root.querySelectorAll('.grimoire-list button')].map((b) => text(b))).not.toContain('Choronzon');
    app.view.value = 'hive';
    app.redraw();
    await afterTheFall(app);
    await app.click('Swarm');
    expect(app.root.querySelector('svg.map')!.getAttribute('data-shell')).toBe('choronzon');
    expect(reading(app.root)).toEqual(["Choronzon · averse to Da'ath", 'not yet defeated · bounty 1837', 'Chosen']);
    expect(text(app.root.querySelector('.goal .value'))).toBe("Take Choronzon's heart");
    await app.click('Grimoire');
    const titles = [...app.root.querySelectorAll('.grimoire-list button')].map((b) => text(b));
    expect(titles).toContain('Choronzon');
    expect(titles).not.toContain('Satariel');
    const entry = [...app.root.querySelectorAll('.grimoire-list button')].find((b) => text(b) === 'Choronzon') as HTMLButtonElement;
    entry.click();
    await Promise.resolve();
    app.redraw();
    expect(text(app.root.querySelector('.grimoire'))).toContain("Averse to Da'ath");
    expect(text(app.root.querySelector('.grimoire'))).toContain('She scatters the rally marker');
  });
});

describe('past Thaumiel (spec 08, Numbered shells)', () => {
  /** Thaumiel's last cell, with every shell below her fallen once. */
  const onThaumiel = (): GameState => {
    const s = lastCell('thaumiel');
    const below = ['lilith', 'gamaliel', 'samael', 'aarab-zaraq', 'thagirion', 'golachab', 'ghagsheblah', 'choronzon', 'satariel', 'ghagiel'] as const;
    return { ...s, ladder: { ...s.ladder, defeats: below.map((shell) => ({ shell, vows: [], credited: 0 })) } };
  };

  it('offers Shell 11 in the bivouac after Thaumiel’s fall, the Goal naming its heart and the Grimoire the Numbered shells entry', async () => {
    const app = inBrowser(onThaumiel()).open();
    app.view.value = 'grimoire';
    app.redraw();
    expect([...app.root.querySelectorAll('.grimoire-list button')].map((b) => text(b))).not.toContain('Numbered shells');
    app.view.value = 'hive';
    app.redraw();
    await afterTheFall(app);
    await app.click('Swarm');
    expect(app.root.querySelector('svg.map')!.getAttribute('data-shell')).toBe('shell-11');
    // 10 × 1.8^11 = 6426.8, rounded.
    expect(reading(app.root)).toEqual(['‹Shell 11› · averse to no sphere', 'not yet defeated · bounty 6427', 'Chosen']);
    expect(app.root.querySelector('.tree-cell[data-tree-cell="numbered"]')?.getAttribute('aria-label')).toBe('Shell 11');
    expect(buttonNamed(app.root, 'Down a numbered shell')?.disabled).toBe(true);
    expect(buttonNamed(app.root, 'Up a numbered shell')?.disabled).toBe(true);
    expect(text(app.root.querySelector('.goal .value'))).toBe("Take Shell 11's heart");
    await app.click('Grimoire');
    const entry = [...app.root.querySelectorAll('.grimoire-list button')].find((b) => text(b) === 'Numbered shells') as HTMLButtonElement;
    entry.click();
    await Promise.resolve();
    app.redraw();
    expect(text(app.root.querySelector('.grimoire'))).toContain('Each shell beyond her is named by its place on the ladder, Shell 11 first');
  });

  it('steps the numbered cell down through the numbered shells defeated, any of them chosen again', async () => {
    const s = lastCell('shell-12');
    const below = ['lilith', 'gamaliel', 'samael', 'aarab-zaraq', 'thagirion', 'golachab', 'ghagsheblah', 'choronzon', 'satariel', 'ghagiel', 'thaumiel', 'shell-11'] as const;
    const app = inBrowser({ ...s, ladder: { ...s.ladder, defeats: below.map((shell) => ({ shell, vows: [], credited: 0 })) } }).open();
    await afterTheFall(app);
    await app.click('Swarm');
    expect(app.root.querySelector('.tree-cell[data-tree-cell="numbered"]')?.getAttribute('aria-label')).toBe('Shell 13');
    // 10 × 1.8^13 = 20822.6, rounded.
    expect(reading(app.root).slice(0, 2)).toEqual(['‹Shell 13› · averse to no sphere', 'not yet defeated · bounty 20823']);
    expect(buttonNamed(app.root, 'Up a numbered shell')?.disabled).toBe(true);
    await app.click('Down a numbered shell');
    await app.click('Down a numbered shell');
    expect(reading(app.root)[1]).toMatch(/^defeated 1 · bounty /);
    expect(buttonNamed(app.root, 'Down a numbered shell')?.disabled).toBe(true);
    await app.click('Choose Shell 11');
    expect(app.root.querySelector('svg.map')!.getAttribute('data-shell')).toBe('shell-11');
    expect(app.root.querySelector('.tree-cell[data-tree-cell="numbered"]')?.getAttribute('data-chosen')).toBe('true');
    // Another cell tapped and the numbered cell tapped again: it still shows the shell it was stepped to.
    await app.tap('Thaumiel');
    await app.tap('Shell 11');
    expect(reading(app.root)[2]).toBe('Chosen');
  });
});
