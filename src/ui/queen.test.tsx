// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'preact';
import { signal, type ReadonlySignal } from '@preact/signals';
import { App, type View } from './App';
import { browser } from './tab.test-helper';
import { acted } from '../engine/cadence.test-helper';
import { lastHeart } from '../engine/ground.test-helper';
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

/** Lilith falling in the first second of a 10-minute session on h1, ended, the report closed, the hive swarmed to Gamaliel and played there as long, and the Tree opened: drawn in a fake browser. */
async function onTree() {
  const b = browser(acted(advanceTo(lastHeart(), 0), { type: 'seeOpening', at: 0 }, { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 }));
  const tab = b.open();
  const drawn = draw(tab.state, tab.dispatch, b.now);
  const click = async (name: string) => {
    const button = buttonNamed(drawn.root, name);
    if (!button) throw new Error(`no button ${name}`);
    button.click();
    await Promise.resolve();
    drawn.redraw();
  };
  const session = async () => {
    tab.dispatch({ type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 25, at: b.now() });
    b.pass(10 * MIN);
    tab.frame(b.now());
    drawn.redraw();
    await click('End');
    await click('Tend');
  };
  await session();
  tab.dispatch({ type: 'swarm', at: b.now() });
  await session();
  await click('Crossroads');
  return { ...drawn, click };
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = '';
});

describe('the Queen on the Tree, and the sheet (spec 09, What lasts; #584)', () => {
  const sheet = (root: Element) => root.querySelector('.queen-sheet');
  const place = (root: Element) => [...group(root, 'Queen')!.querySelectorAll('.queen-row li')].map(text);

  it('has a small place that says each power now and the jelly given in all, and opens the sheet', async () => {
    const app = await onTree();
    expect(place(app.root)).toEqual(['honey ×1', 'hatching ×1', 'raising cells ×1', 'strike ×1', 'wax ×1', 'magic ×1']);
    expect(text(group(app.root, 'Queen')!.querySelector('.tree-head span'))).toBe('30 royal jelly to give · 0 given');
    expect(sheet(app.root)).toBeNull();
    await app.click('Queen powers 6 can be raised');
    await app.click('Nursery, next level, 5 royal jelly');
    await app.click('Nursery, next level, 8 royal jelly');
    // It stays open as they are bought.
    expect(sheet(app.root)).not.toBeNull();
    await app.click('Close');
    expect(sheet(app.root)).toBeNull();
    expect(place(app.root)[1]).toBe('hatching ×9');
    expect(text(group(app.root, 'Queen')!.querySelector('.tree-head span'))).toBe('17 royal jelly to give · 13 given');
  });

  it('lists a power a lever by its building, with what it multiplies and what the hive makes now and with it, ☿’s not offered', async () => {
    const app = await onTree();
    await app.click('Queen powers 6 can be raised');
    expect(rows(sheet(app.root))).toEqual([
      { readout: 'Heart · workers make honey faster ×1 → ×3 · now 2.65/s → 7.95', button: '5 royal jelly' },
      { readout: 'Nursery · bees hatch faster ×1 → ×3 · now 13.5/h → 40.4', button: '5 royal jelly' },
      { readout: 'Lodge · builders raise cells faster ×1 → ×3 · now 6.18/s → 18.5', button: '5 royal jelly' },
      { readout: 'Armoury · soldiers take ground faster ×1 → ×3 · now 0/s → 24.3', button: '5 royal jelly' },
      { readout: 'Chandlery · chandlers lay wax faster ×1 → ×3 · none at work now', button: '5 royal jelly' },
      { readout: 'Shrine · melissae wear veils down faster ×1 → ×3 · now 0/s → 19.6', button: '5 royal jelly' },
      // The second hive's slot, under the powers (#605).
      { readout: 'Second hive · Keep two and play one at a time. In a session the other takes over when a heart falls.', button: '45 royal jelly' },
    ]);
    // 30 jelly: every first level is within reach.
    expect(buttonNamed(app.root, 'Heart, next level, 5 royal jelly')?.disabled).toBe(false);
    expect(buttonNamed(app.root, 'Shrine, next level, 5 royal jelly')?.disabled).toBe(false);
  });

  it('spends the jelly shown on the ledger and raises the power’s row, felt at once', async () => {
    const app = await onTree();
    await app.click('Queen powers 6 can be raised');
    expect(ledger(app.root, 'Royal jelly')).toBe('Royal jelly · 30');
    await app.click('Nursery, next level, 5 royal jelly');
    expect(ledger(app.root, 'Royal jelly')).toBe('Royal jelly · 25');
    // 0.003 bees a second and the nurses a first Nursery has trained, × 3 now.
    expect(rows(sheet(app.root)).find((r) => r.readout!.startsWith('Nursery'))).toEqual({ readout: 'Nursery · bees hatch faster ×3 → ×9 · now 40.4/h → 121', button: '8 royal jelly' });
  });

  it('shows the powers held on the hive screen, read-only, in the Heart’s Inspector, and keeps them through a swarm', async () => {
    const app = await onTree();
    await app.click('Queen powers 6 can be raised');
    await app.click('Nursery, next level, 5 royal jelly');
    await app.click('Close');
    await app.click('Hive');
    expect(group(app.root, 'Queen')).toBeNull();
    // Swarmed by hand to a fresh Gamaliel, confirmed on its sheet, which gives way to the map.
    await app.click('Crossroads');
    await app.click('Swarm');
    await app.click('Swarm to a fresh Braula');
    // The shell's own 36 bees, hatching three times as fast.
    expect(ledger(app.root, 'Bees')).toBe('Bees · 36 · +0.5/min');
    (app.root.querySelector(`[data-cell="${HEART}"]`) as SVGElement).dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await Promise.resolve();
    app.redraw();
    const lines = inspector(app.root);
    expect(lines.at(-1)).toBe('Queen powers · hatching ×3');
    // By the emblem, not among what decides the cell (#575).
    expect(app.root.querySelector('.inspector-who .inspector-powers')).not.toBeNull();
    expect(lines.length).toBeLessThanOrEqual(5);
    // Read-only: powers are bought on the Tree, never on the hive screen.
    expect([...app.root.querySelectorAll('button')].some((b) => /jelly/.test(b.getAttribute('aria-label') ?? ''))).toBe(false);
  });
});
