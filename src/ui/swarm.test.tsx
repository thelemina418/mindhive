// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'preact';
import { signal, type ReadonlySignal } from '@preact/signals';
import { App, type View } from './App';
import { browser } from './tab.test-helper';
import { acted } from '../engine/cadence.test-helper';
import { lastCell } from '../engine/ground.test-helper';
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
  return { root, redraw, view };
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
/** The rows of the bivouac panel's group named `group`. */
const panelRows = (root: Element, group = 'Shells') => [...root.querySelectorAll(`.bivouac-group[aria-label="${group}"] .bivouac-row .readout`)].map((r) => text(r));

/** Lilith's fall played through the screen: a 10-minute session on h1 in which she falls in the first second, then `Tend`. */
async function afterTheFall(app: ReturnType<ReturnType<typeof inBrowser>['open']>) {
  app.begin();
  app.pass(10 * MIN);
  await app.click('End');
  await app.click('Tend');
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = '';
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

  it('appears after the first fall, drawn disabled in focus', async () => {
    const app = inBrowser(lastCell()).open();
    await afterTheFall(app);
    expect(buttonNamed(app.root, 'Swarm')?.disabled).toBe(false);
    // At the foot of the tending panel, under its sections, never in the session bar (#322).
    expect(app.root.querySelector('.column .panel > :last-child .swarm')).not.toBeNull();
    expect(app.root.querySelector('.session-bar .swarm')).toBeNull();
    app.begin();
    expect(buttonNamed(app.root, 'Swarm')?.disabled).toBe(true);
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
    // A game begun on Lilith, as before Naamah: Naamah is open, not fallen (#305).
    expect(panelRows(app.root)).toEqual(['Naamah · not yet defeated · bounty 6', 'Lilith · defeated 1 · bounty 3', 'Gamaliel · not yet defeated · bounty 18']);
    expect(text(app.root.querySelector('.goal'))).toBe("Take Gamaliel's heart");
  });

  it('reads the faint map’s cells in the Inspector, with nothing to do there', async () => {
    const app = inBrowser(lastCell()).open();
    await afterTheFall(app);
    await app.click('Swarm');
    (app.root.querySelector('[data-cell="8,0"]') as SVGElement).dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await Promise.resolve();
    app.redraw();
    const inspector = app.root.querySelector('.inspector')!;
    expect(text(inspector.querySelector('p'))).toBe('Ground · Gamaliel’s · depth 14');
    expect(inspector.querySelectorAll('button')).toHaveLength(0);
  });

  it('chooses a shell from the panel, and leaving returns to tending on it', async () => {
    const app = inBrowser(lastCell()).open();
    await afterTheFall(app);
    await app.click('Swarm');
    await app.click('Choose Lilith');
    expect(app.root.querySelector('svg.map')!.getAttribute('data-shell')).toBe('lilith');
    expect(buttonNamed(app.root, 'Choose Lilith')?.getAttribute('aria-pressed')).toBe('true');
    await app.click('Choose Gamaliel');
    await app.click('Take flight');
    expect(app.root.querySelector('.session-bar')!.getAttribute('data-mode')).toBe('tending');
    const map = app.root.querySelector('svg.map')!;
    expect(map.classList.contains('faint')).toBe(false);
    expect(map.getAttribute('data-shell')).toBe('gamaliel');
    expect(map.querySelectorAll('.bee').length).toBeGreaterThan(0);
    expect(buttonNamed(app.root, 'Begin focus')).toBeDefined();
    // No honey yet, so no buildings panel: the comb's line waits for it, and the Goal names her heart (#305).
    expect(text(app.root.querySelector('.goal'))).toBe("Take Gamaliel's heart");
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
    expect(panelRows(app.root).at(-1)).toBe('Choronzon · not yet defeated · bounty 1837');
    expect(text(app.root.querySelector('.goal'))).toBe("Take Choronzon's heart");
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
    expect(panelRows(app.root).at(-1)).toBe('Shell 11 · not yet defeated · bounty 6427');
    expect(text(app.root.querySelector('.goal'))).toBe("Take Shell 11's heart");
    await app.click('Grimoire');
    const entry = [...app.root.querySelectorAll('.grimoire-list button')].find((b) => text(b) === 'Numbered shells') as HTMLButtonElement;
    entry.click();
    await Promise.resolve();
    app.redraw();
    expect(text(app.root.querySelector('.grimoire'))).toContain('Each shell beyond her is named by its place on the ladder, Shell 11 first');
  });
});
