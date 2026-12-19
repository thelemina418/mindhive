// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { createHost } from './host';
import { apply, heartOf, shellById, type GameState } from '../engine/engine';
import { acted, habited } from '../engine/cadence.test-helper';
import { lastOfGhagsheblah, MARK, onChoronzon } from '../engine/choronzon.test-helper';
import { fallAndSwarm } from '../engine/climb.test-helper';
import { inspectorLines } from './inspect';
import { inspectorText } from './inspector.test-helper';

/** The App drawn through a host on a fake clock: `pass` moves the clock on and renders a frame. */
function play(initial: GameState, from = 0) {
  let t = from;
  const host = createHost(apply(initial, { type: 'seeOpening', at: t }), t);
  const root = document.createElement('div');
  document.body.append(root);
  const view = signal<View>('hive');
  const selected = signal<string | null>(null);
  const draw = () =>
    render(
      <App state={host.state} dispatch={host.dispatch} now={() => t} view={view} selected={selected} saves={{ exportText: () => '', importText: () => true, clearSave: () => {} }} />,
      root,
    );
  draw();
  return {
    host,
    root,
    pass(ms: number) {
      t += ms;
      host.frame(t);
      draw();
    },
  };
}

const click = async (el: Element | null) => {
  if (!el) throw new Error('no such control');
  el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  await Promise.resolve();
};
const inspector = (root: Element) => root.querySelector('[aria-label="Inspector"]');
const action = (root: Element, name: string) => [...(inspector(root)?.querySelectorAll('button') ?? [])].find((b) => b.textContent?.trim() === name) ?? null;
const actions = (root: Element) => [...(inspector(root)?.querySelectorAll('.inspector-actions button') ?? [])].map((b) => b.textContent?.trim());
const rallyLine = (root: Element) => [...root.querySelectorAll('[aria-label="Front"] .order')].map((p) => p.textContent?.trim()).find((t) => t?.startsWith('Rally'));
const marks = (root: Element) => [...root.querySelectorAll('svg.map [data-cell]')].filter((g) => g.querySelector('[data-rally]')).map((g) => g.getAttribute('data-cell'));

describe('the rally marker on the map and in the Inspector (spec 04, UI)', () => {
  it('sets the marker with Rally and clears it with Clear rally, in tending', async () => {
    const app = play(habited());
    expect(rallyLine(app.root)).toBe('Rally · none');
    expect(marks(app.root)).toEqual([]);
    await click(app.root.querySelector('[data-cell="2,2"]'));
    app.pass(16);
    expect(actions(app.root)).toEqual(['Rally']);
    // The pennant stands before the word on the control that sets the marker (ADR 0025), and on the one that clears it.
    expect(action(app.root, 'Rally')!.firstElementChild?.matches('svg.pennant[aria-hidden="true"]')).toBe(true);
    await click(action(app.root, 'Rally'));
    app.pass(16);
    expect(app.host.state.value.orders.rally).toBe('2,2');
    expect(marks(app.root)).toEqual(['2,2']);
    expect(rallyLine(app.root)).toMatch(/^Rally · depth 4 · \d+ front cells? near$/);
    // On the marker's cell, it clears; on another, it moves.
    expect(actions(app.root)).toEqual(['Clear rally']);
    await click(app.root.querySelector('[data-cell="2,1"]'));
    app.pass(16);
    await click(action(app.root, 'Rally'));
    app.pass(16);
    expect(marks(app.root)).toEqual(['2,1']);
    await click(action(app.root, 'Clear rally'));
    app.pass(16);
    expect(app.host.state.value.orders.rally).toBeNull();
    expect(marks(app.root)).toEqual([]);
    expect(rallyLine(app.root)).toBe('Rally · none');
  });

  it('draws the marker but offers neither action in focus', async () => {
    const app = play(acted(habited(), { type: 'setRally', rally: '2,2', at: 0 }, { type: 'beginFocus', habit: 'h1', minutes: 25, at: 0 }));
    expect(app.host.state.value.session.mode).toBe('focus');
    expect(marks(app.root)).toEqual(['2,2']);
    await click(app.root.querySelector('[data-cell="2,2"]'));
    app.pass(16);
    expect(inspector(app.root)).not.toBeNull();
    expect(actions(app.root)).toEqual([]);
    await click(app.root.querySelector('[data-cell="0,1"]'));
    app.pass(16);
    expect(actions(app.root)).toEqual([]);
  });
});

const lines = (root: Element) => inspectorText(root) ?? [];

describe('Choronzon scatters the rally marker (spec 08, Choronzon and the supernal shells)', () => {
  it('draws no marker, sets none on a map click, shows the control unavailable and says why', async () => {
    const app = play(onChoronzon(), 60_000);
    expect(app.host.state.value.orders.rally).toBe(MARK);
    expect(marks(app.root)).toEqual([]);
    expect(rallyLine(app.root)).toBe('Rally · scattered by Choronzon');
    await click(app.root.querySelector('[data-cell="3,1"]'));
    app.pass(16);
    expect(app.host.state.value.orders.rally).toBe(MARK);
    // Under the card's heading, on every cell during her attempt.
    expect(lines(app.root)[0]).toMatch(/ · rally marker scattered$/);
    expect(action(app.root, 'Rally')?.disabled).toBe(true);
    await click(action(app.root, 'Rally'));
    app.pass(16);
    expect(app.host.state.value.orders.rally).toBe(MARK);
    // On the marker's own cell, nothing is drawn and nothing clears it.
    await click(app.root.querySelector(`[data-cell="${MARK}"]`));
    app.pass(16);
    expect(marks(app.root)).toEqual([]);
    expect(action(app.root, 'Rally')?.disabled).toBe(true);
  });

  it('names her rule on her heart in the bivouac, and on no other cell there', () => {
    const b = fallAndSwarm(lastOfGhagsheblah(), 0, 60_000);
    expect(b.bivouac?.shell).toBe('choronzon');
    expect(inspectorLines(b, heartOf(shellById('choronzon')))[0]).toMatch(/^Choronzon’s heart · depth \d+ · rally marker scattered$/);
    expect(inspectorLines(b, '3,1').join(' ')).not.toMatch(/scattered/);
  });
});
