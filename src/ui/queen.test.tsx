// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'preact';
import { rowReads } from './mark-rows.test-helper';
import { signal, type ReadonlySignal } from '@preact/signals';
import { App, type View } from './App';
import { browser } from './tab.test-helper';
import { acted } from '../engine/cadence.test-helper';
import { lastCell } from '../engine/ground.test-helper';
import { advanceTo, HEART, type Action, type GameState } from '../engine/engine';
import { inspectorText } from './inspector.test-helper';

const MIN = 60_000;

/** The App drawn for a live state and dispatch into a fresh container. */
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
  return { root, redraw };
}

const text = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, ' ').trim();
const buttonNamed = (root: Element, name: string) =>
  [...root.querySelectorAll('button')].find((b) => text(b) === name || b.getAttribute('aria-label') === name) as HTMLButtonElement | undefined;
const group = (root: Element, name: string) => root.querySelector(`.tree-group[aria-label="${name}"]`);
const rows = (el: Element | null) => [...(el?.querySelectorAll('.tree-row') ?? [])].map((r) => ({ readout: text(r.querySelector('.readout')), button: text(r.querySelector('button')) }));
const ledger = (root: Element, name: string) => [...root.querySelectorAll('.ledger')].map((p) => text(p)).find((t) => t?.startsWith(name));
const inspector = (root: Element) => inspectorText(root) ?? [];

/** Lilith falling in the first second of a 10-minute session on h1, the hive swarming by itself to Gamaliel, ended, the report closed, and the Tree opened: drawn in a fake browser. */
async function onTree() {
  const b = browser(acted(advanceTo(lastCell(), 0), { type: 'seeOpening', at: 0 }, { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 }));
  const tab = b.open();
  const drawn = draw(tab.state, tab.dispatch, b.now);
  const click = async (name: string) => {
    const button = buttonNamed(drawn.root, name);
    if (!button) throw new Error(`no button ${name}`);
    button.click();
    await Promise.resolve();
    drawn.redraw();
  };
  tab.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 25, at: b.now() });
  b.pass(10 * MIN);
  tab.frame(b.now());
  drawn.redraw();
  await click('End');
  await click('Tend');
  await click('Tree');
  return { ...drawn, click };
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = '';
});

describe('the Queen powers on the Tree (spec 06, Between shells)', () => {
  it('lists the threshold’s three powers as name · level · effect, each first level’s button carrying the same price, then Temenos at its own, each read at an attempt’s start saying so', async () => {
    const app = await onTree();
    // 12 bees, × 1.5 = 18. 160 honey, + 500 = 660. Hatching 1/300 bees/s is 12 an hour; × 1.25 = 15.
    expect(rows(group(app.root, 'Queen powers'))).toEqual([
      { readout: 'Fecund · 0 · starting brood ×1.5 · 12 → 18 · from the next attempt', button: '5 jelly' },
      { readout: 'Viaticum · 0 · +500 honey to start · 160 → 660 · from the next attempt', button: '5 jelly' },
      { readout: 'Quickening · 0 · hatching ×1.25 · 12 → 15/h', button: '5 jelly' },
      // No kit packed: none of it to arrive at level 2.
      { readout: 'Temenos · 0 · the kit at level 2 · 0 → 0 · from the next attempt', button: '20 jelly' },
    ]);
    // 10 jelly: every first level is within reach, Temenos not.
    expect(buttonNamed(app.root, 'Fecund, next level, 5 jelly')?.disabled).toBe(false);
    expect(buttonNamed(app.root, 'Quickening, next level, 5 jelly')?.disabled).toBe(false);
    expect(buttonNamed(app.root, 'Temenos, next level, 20 jelly')?.disabled).toBe(true);
  });

  it('spends the jelly shown on the ledger and raises the power’s row', async () => {
    const app = await onTree();
    expect(ledger(app.root, 'Royal jelly')).toBe('Royal jelly · 10');
    await app.click('Fecund, next level, 5 jelly');
    expect(ledger(app.root, 'Royal jelly')).toBe('Royal jelly · 5');
    // 12 × 1.5 = 18, × 1.5 = 27.
    expect(rows(group(app.root, 'Queen powers'))[0]).toEqual({ readout: 'Fecund · 1 · starting brood ×1.5 · 18 → 27 · from the next attempt', button: '10 jelly' });
    expect(buttonNamed(app.root, 'Fecund, next level, 10 jelly')?.disabled).toBe(true);
  });

  it('shows the powers held in the attempt after, read-only, in the Heart’s Inspector', async () => {
    const app = await onTree();
    await app.click('Fecund, next level, 5 jelly');
    await app.click('Hive');
    expect(group(app.root, 'Queen powers')).toBeNull();
    // Swarmed by hand to a fresh Gamaliel, asked once since she stands.
    await app.click('Swarm');
    await app.click('Swarm');
    // Fecund 1: 12 × 1.5 = 18 bees, builders in proportion 2 × 1.5 = 3; of the 15 left round(40% × 15) = 6 soldiers, 9 workers, with Regnum's cell's room (spec 06, Virtues).
    expect(ledger(app.root, 'Bees')).toMatch(/^Bees · 18 · \+[\d.]+\/min$/);
    expect(rowReads(app.root.querySelector('[aria-label="Bees"]')).map((o) => o?.split(' · ').slice(0, 3).join(' · '))).toEqual(['Soldiers · 40% · 6', 'Workers · 9 · room 20', 'Builders · 3 · room 4']);
    (app.root.querySelector(`[data-cell="${HEART}"]`) as SVGElement).dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await Promise.resolve();
    app.redraw();
    const lines = inspector(app.root);
    expect(lines.at(-1)).toBe('Queen powers · Fecund 1');
    expect(lines.length).toBeLessThanOrEqual(5);
    // Read-only: powers are bought on the Tree, never on the hive screen.
    expect([...app.root.querySelectorAll('button')].some((b) => /jelly/.test(b.getAttribute('aria-label') ?? ''))).toBe(false);
  });
});
