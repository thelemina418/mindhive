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
import { PENNANT } from './Pennant';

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
/** The Aim row's four choices: each word, whether it is the one in effect, and whether it can be chosen. */
const aims = (root: Element) => [...root.querySelectorAll<HTMLButtonElement>('[aria-label="Front"] .aim-row button')].map((b) => `${b.textContent?.trim()}${b.getAttribute('aria-pressed') === 'true' ? ' on' : ''}${b.disabled ? ' unavailable' : ''}`);
const aim = (root: Element, word: string) => [...root.querySelectorAll<HTMLButtonElement>('[aria-label="Front"] .aim-row button')].find((b) => b.textContent?.trim() === word) ?? null;
/** How the map draws each marker: `aimed`, or `quiet` while the aim is not rally. */
const drawn = (root: Element) => [...root.querySelectorAll('svg.map [data-rally]')].map((g) => g.getAttribute('data-rally'));
const marks = (root: Element) => [...root.querySelectorAll('svg.map [data-cell]')].filter((g) => g.querySelector('[data-rally]')).map((g) => g.getAttribute('data-cell'));

describe('the rally marker on the map and in the Inspector (spec 04, UI)', () => {
  it('sets the marker with Rally and clears it with Clear rally, in tending', async () => {
    const app = play(habited());
    // With no marker rally cannot be chosen: it keeps its place, unavailable.
    expect(aims(app.root)).toEqual(['wide on', 'deposits', 'heart', 'rally unavailable']);
    expect(app.root.querySelectorAll('[aria-label="Front"] [data-row="rally"]')).toHaveLength(0);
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
    // Marking a cell sets the aim to rally: the pennant on the map, and on the choice.
    expect(app.host.state.value.orders.aim).toBe('rally');
    expect(aims(app.root)).toEqual(['wide', 'deposits', 'heart', 'rally on']);
    expect(aim(app.root, 'rally')?.querySelector('.pennant')).not.toBeNull();
    expect(drawn(app.root)).toEqual(['aimed']);
    expect(app.root.querySelector('svg.map [data-rally] path')?.getAttribute('d')).toBe(PENNANT);
    // Another aim chosen, the marker stays, drawn quiet; rally chosen again, it steers again.
    await click(aim(app.root, 'heart'));
    app.pass(16);
    expect([app.host.state.value.orders.aim, app.host.state.value.orders.rally]).toEqual(['heart', '2,2']);
    expect(drawn(app.root)).toEqual(['quiet']);
    expect(aims(app.root)).toEqual(['wide', 'deposits', 'heart on', 'rally']);
    await click(aim(app.root, 'rally'));
    app.pass(16);
    expect(app.host.state.value.orders.aim).toBe('rally');
    expect(drawn(app.root)).toEqual(['aimed']);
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
    // Cleared, the aim is wide again.
    expect(app.host.state.value.orders.aim).toBe('wide');
    expect(aims(app.root)).toEqual(['wide on', 'deposits', 'heart', 'rally unavailable']);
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
    // The aim left on rally acts as wide on her, and rally cannot be chosen.
    expect(app.host.state.value.orders.aim).toBe('rally');
    expect(aims(app.root)).toEqual(['wide on', 'deposits', 'heart', 'rally unavailable']);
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

  it('names her rule on no cell before the swarm to her, and on every cell once there, her heart included', () => {
    const before = lastOfGhagsheblah();
    expect(inspectorLines(before, '3,1').join(' ')).not.toMatch(/scattered/);
    const b = fallAndSwarm(before, 0, 60_000);
    expect(b.ladder.shell).toBe('choronzon');
    expect(inspectorLines(b, heartOf(shellById('choronzon')))[0]).toMatch(/^Choronzon’s heart · depth \d+ · rally marker scattered$/);
    expect(inspectorLines(b, '3,1')[0]).toMatch(/ · rally marker scattered$/);
  });
});
