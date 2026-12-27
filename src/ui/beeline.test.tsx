// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { createHost } from './host';
import { apply, heartOf, shellById, shortestBeeline, type GameState } from '../engine/engine';
import { acted, habited } from '../engine/cadence.test-helper';
import { armed, army } from '../engine/ground.test-helper';
import { lastOfGhagsheblah, MARK, onChoronzon } from '../engine/choronzon.test-helper';
import { traceOver, tracesFrom } from './tracing';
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
/** How the map draws each pennant: `aimed`, or `quiet` while the aim is not the beeline. */
const drawn = (root: Element) => [...root.querySelectorAll('svg.map [data-beeline-end]')].map((g) => g.getAttribute('data-beeline-end'));
const pennants = (root: Element) => [...root.querySelectorAll('svg.map [data-cell]')].filter((g) => g.querySelector('[data-beeline-end]')).map((g) => g.getAttribute('data-cell'));
/** The beeline's line on the map: its steps, `done` for a step into a cell taken. */
const line = (root: Element) => [...root.querySelectorAll('svg.map .beeline path.line')].map((p) => (p.getAttribute('data-done') ? 'done' : 'to take'));

describe('the beeline on the map and in the Inspector (spec 04, The beeline)', () => {
  it('draws the shortest with Beeline, clears it with Clear beeline, in tending', async () => {
    const app = play(army(armed(habited())));
    const tapped = shortestBeeline(habited(), '2,2')!;
    // With none drawn the beeline cannot be the aim: it keeps its place, unavailable.
    expect(aims(app.root)).toEqual(['wide on', 'deposits', 'heart', 'beeline unavailable']);
    expect(pennants(app.root)).toEqual([]);
    expect(line(app.root)).toEqual([]);
    await click(app.root.querySelector('[data-cell="2,2"]'));
    app.pass(16);
    expect(actions(app.root)).toEqual(['Beeline']);
    // The pennant stands before the word on the control that draws it (ADR 0025), and on the one that clears it.
    expect(action(app.root, 'Beeline')!.firstElementChild?.matches('svg.pennant[aria-hidden="true"]')).toBe(true);
    await click(action(app.root, 'Beeline'));
    app.pass(16);
    expect(app.host.state.value.orders.beeline?.cells).toEqual(tapped);
    expect(pennants(app.root)).toEqual(['2,2']);
    // One line from the hive's ground through each of its cells, none taken yet.
    expect(line(app.root)).toEqual(tapped.map(() => 'to take'));
    expect(app.root.querySelector('svg.map [data-beeline-end] path')?.getAttribute('d')).toBe(PENNANT);
    // Drawing it sets the aim to it: the pennant on the choice too, and its readout on the cell's card.
    expect(aims(app.root)).toEqual(['wide', 'deposits', 'heart', 'beeline on']);
    expect(aim(app.root, 'beeline')?.querySelector('.pennant')).not.toBeNull();
    expect(app.root.querySelector('[aria-label="Front"] .aim-row .choice')?.getAttribute('aria-label')).toMatch(new RegExp(`^Aim · beeline · striking depth \\d+ · Beeline · ${tapped.length} cells · 0 taken · ends at depth \\d+$`));
    expect(lines(app.root)[0]).toMatch(/ · beeline · \d+ cells · 0 taken · ends at depth \d+$/);
    expect(drawn(app.root)).toEqual(['aimed']);
    // Another aim chosen, the beeline stays, drawn quiet; chosen again, it steers again.
    await click(aim(app.root, 'heart'));
    app.pass(16);
    expect(app.host.state.value.orders.aim).toBe('heart');
    expect(drawn(app.root)).toEqual(['quiet']);
    expect(app.root.querySelector('svg.map .beeline.quiet')).not.toBeNull();
    await click(aim(app.root, 'beeline'));
    app.pass(16);
    expect(drawn(app.root)).toEqual(['aimed']);
    // On its last cell it clears; on another cell of the shell's, a new one replaces it.
    expect(actions(app.root)).toEqual(['Clear beeline']);
    await click(app.root.querySelector('[data-cell="2,0"]'));
    app.pass(16);
    await click(action(app.root, 'Beeline'));
    app.pass(16);
    expect(pennants(app.root)).toEqual(['2,0']);
    await click(action(app.root, 'Clear beeline'));
    app.pass(16);
    expect(app.host.state.value.orders.beeline).toBeNull();
    expect(pennants(app.root)).toEqual([]);
    // Cleared, the aim is the one the first was drawn over: a beeline drawn over another keeps it.
    expect(app.host.state.value.orders.aim).toBe('wide');
    expect(aims(app.root)).toEqual(['wide on', 'deposits', 'heart', 'beeline unavailable']);
  });

  it('reads its readout in the map’s line, at its left, from the first beeline drawn: none before, `Beeline · none` once cleared', async () => {
    const app = play(army(habited()));
    const readout = () => app.root.querySelector('.map-tools .beeline-readout')?.textContent ?? null;
    expect(readout()).toBeNull();
    const tapped = shortestBeeline(habited(), '2,2')!;
    await click(app.root.querySelector('[data-cell="2,2"]'));
    app.pass(16);
    await click(action(app.root, 'Beeline'));
    app.pass(16);
    expect(readout()).toMatch(new RegExp(`^Beeline · ${tapped.length} cells · 0 taken · ends at depth \\d+$`));
    expect(app.root.querySelector('.map-tools')?.firstElementChild?.classList.contains('beeline-readout')).toBe(true);
    await click(action(app.root, 'Clear beeline'));
    app.pass(16);
    expect(readout()).toBe('Beeline · none');
  });

  it('draws a step into a cell already taken as done', () => {
    const h = habited();
    const drawnOn = acted(h, { type: 'setBeeline', beeline: ['2,0', '2,1'], at: 0 });
    const taken: GameState = { ...drawnOn, map: { ...drawnOn.map, cells: { ...drawnOn.map.cells, '2,0': { ...drawnOn.map.cells['2,0']!, side: 'hive' } } } };
    const app = play(taken);
    expect(line(app.root)).toEqual(['done', 'to take']);
  });

  it('draws the beeline but offers neither action in focus', async () => {
    const app = play(acted(habited(), { type: 'setBeeline', beeline: ['2,0', '2,1'], at: 0 }, { type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 25, at: 0 }));
    expect(app.host.state.value.session.mode).toBe('focus');
    expect(pennants(app.root)).toEqual(['2,1']);
    await click(app.root.querySelector('[data-cell="2,1"]'));
    app.pass(16);
    expect(inspector(app.root)).not.toBeNull();
    expect(actions(app.root)).toEqual([]);
  });
});

describe('a drag draws an exact beeline (spec 04, The beeline)', () => {
  it('starts on the hive’s ground beside the shell’s, in tending only', () => {
    const h = habited();
    expect(tracesFrom(h, '1,0')).toBe(true);
    // The Heart has no cell of the shell's beside it; the shell's cells and gaps start none.
    expect(tracesFrom(h, '0,0')).toBe(false);
    expect(tracesFrom(h, '2,0')).toBe(false);
    expect(tracesFrom(acted(h, { type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 25, at: 0 }), '1,0')).toBe(false);
  });

  it('adds each cell of the shell’s it passes over beside the last, takes the last off going back, and skips the rest', () => {
    const h = habited();
    const over = (keys: string[]) => keys.reduce((t, k) => traceOver(h, t, k), { from: '1,0', cells: [] as readonly string[] });
    expect(over(['2,0', '2,1'])).toEqual({ from: '1,0', cells: ['2,0', '2,1'] });
    // Back over 2,0 takes 2,1 off, and back over the hive's cell takes 2,0 off; a cell not beside the last, or the hive's own, is passed by.
    expect(over(['2,0', '2,1', '2,0'])).toEqual({ from: '1,0', cells: ['2,0'] });
    expect(over(['2,0', '9,0', '0,1'])).toEqual({ from: '1,0', cells: ['2,0'] });
    expect(over(['2,0', '1,0'])).toEqual({ from: '1,0', cells: [] });
    // Before the shell's first cell the drag may move along the hive's ground.
    expect(over(['1,-1'])).toEqual({ from: '1,-1', cells: [] });
  });
});

const lines = (root: Element) => inspectorText(root) ?? [];

describe('Choronzon scatters the beeline (spec 08, Choronzon and the supernal shells)', () => {
  it('draws none, draws none on a map click, shows the control unavailable and says why', async () => {
    const app = play(onChoronzon(), 60_000);
    expect(app.host.state.value.orders.beeline).toBeNull();
    expect(pennants(app.root)).toEqual([]);
    expect(aims(app.root)).toEqual(['wide', 'deposits', 'heart on', 'beeline unavailable']);
    await click(app.root.querySelector(`[data-cell="${MARK}"]`));
    app.pass(16);
    // Under the card's heading, on every cell during the shell's attempt.
    expect(lines(app.root)[0]).toMatch(/ · beeline scattered$/);
    expect(action(app.root, 'Beeline')?.disabled).toBe(true);
    await click(action(app.root, 'Beeline'));
    app.pass(16);
    expect(app.host.state.value.orders.beeline).toBeNull();
    expect(tracesFrom(app.host.state.value, Object.keys(app.host.state.value.map.cells).find((k) => app.host.state.value.map.cells[k]!.side === 'hive')!)).toBe(false);
  });

  it('names the shell’s rule on no cell before the swarm to it, and on every cell once there, its heart included', () => {
    const before = lastOfGhagsheblah();
    expect(inspectorLines(before, '3,1').join(' ')).not.toMatch(/scattered/);
    const b = fallAndSwarm(before, 0, 60_000);
    expect(b.ladder.shell).toBe('choronzon');
    expect(inspectorLines(b, heartOf(shellById('choronzon')))[0]).toMatch(/^Choronzon’s heart · depth \d+ · beeline scattered · Guarded · turns 50% of both$/);
    expect(inspectorLines(b, '3,1')[0]).toMatch(/ · beeline scattered( · |$)/);
  });
});
