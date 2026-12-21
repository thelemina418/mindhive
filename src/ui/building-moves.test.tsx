// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { createHost } from './host';
import { advanceTo, propolis, apply, HEART, type GameState } from '../engine/engine';
import { acted, habited } from '../engine/cadence.test-helper';
import { focusingPlaced } from '../engine/saved.test-helper';
import { inspectorLines } from './inspect';

const MIN = 60_000;
const AT = 50 * MIN;

/** A fresh game with a point bought by hand: room in the propolis for two buildings. */
const pointed = (): GameState => ({ ...habited(), strength: { ...habited().strength, propolis: 1 } });

/**
 * A fresh game's first 50-minute session ended, with a lodge placed on 1,-1 and a nursery on 0,1, held from the
 * start: both stand from the first.
 */
const tended = (): GameState => acted(advanceTo(focusingPlaced(pointed(), [['lodge', '1,-1'], ['nursery', '0,1']], 50), AT), { type: 'endFocus', at: AT });

/** The App drawn through a host on a fake clock from `start` ms: `pass` moves the clock on and renders a frame. */
function play(initial: GameState, start: number) {
  let t = start;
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
    selected,
    pass(ms: number) {
      t += ms;
      host.frame(t);
      draw();
    },
  };
}

type App = ReturnType<typeof play>;

const click = async (app: App, el: Element | null) => {
  if (!el) throw new Error('no such control');
  el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  await Promise.resolve();
  app.pass(16);
};
const cell = (app: App, key: string) => app.root.querySelector(`svg.map [data-cell="${key}"]`);
const inspector = (app: App) => app.root.querySelector('[aria-label="Inspector"]');
const actions = (app: App) => [...(inspector(app)?.querySelectorAll('.inspector-actions button') ?? [])].map((b) => b.textContent?.trim());
const action = (app: App, name: string) => [...(inspector(app)?.querySelectorAll('button') ?? [])].find((b) => b.textContent?.trim() === name) ?? null;
const marks = (app: App) =>
  Object.fromEntries([...app.root.querySelectorAll('svg.map [data-building]')].map((g) => [g.closest('[data-cell]')!.getAttribute('data-cell'), g.getAttribute('data-building')]));

describe('moving and taking down from the Inspector (spec 04, UI)', () => {
  it('offers Move and Take down on a building’s cell in tending, and neither elsewhere', async () => {
    const app = play(tended(), AT);
    await click(app, cell(app, '0,1'));
    expect(actions(app)).toEqual(['Beeline', 'Move', 'Take down']);
    // A card: its heading, its lead, at most four facts, its second line.
    expect(inspectorLines(app.host.state.value, '0,1').length).toBeLessThanOrEqual(7);
    await click(app, cell(app, '1,0'));
    expect(actions(app)).toEqual(['Beeline']);
  });

  it('moves the building with Move, then a click on a free held cell', async () => {
    const app = play(tended(), AT);
    await click(app, cell(app, '1,-1'));
    await click(app, action(app, 'Move'));
    expect(action(app, 'Move')?.getAttribute('aria-pressed')).toBe('true');
    await click(app, cell(app, '1,0'));
    expect(app.host.state.value.buildings).toEqual({ '1,0': 'lodge', '0,1': 'nursery' });
    expect(marks(app)).toEqual({ '1,0': 'lodge', '0,1': 'nursery' });
    // The Inspector follows the building to its new cell, the pick spent.
    expect(app.selected.value).toBe('1,0');
    expect(action(app, 'Move')?.getAttribute('aria-pressed')).toBe('false');
    await click(app, cell(app, '1,1'));
    expect(app.host.state.value.buildings).toEqual({ '1,0': 'lodge', '0,1': 'nursery' });
  });

  it('cancels the pick on a click anywhere else', async () => {
    const app = play(tended(), AT);
    await click(app, cell(app, '1,-1'));
    await click(app, action(app, 'Move'));
    // A cell with a building: no move, the pick cancelled, that cell inspected.
    await click(app, cell(app, '0,1'));
    expect(app.host.state.value.buildings).toEqual({ '1,-1': 'lodge', '0,1': 'nursery' });
    expect(app.selected.value).toBe('0,1');
    await click(app, cell(app, '1,0'));
    expect(app.host.state.value.buildings).toEqual({ '1,-1': 'lodge', '0,1': 'nursery' });
    // Off the map: the pick cancelled too.
    await click(app, cell(app, '1,-1'));
    await click(app, action(app, 'Move'));
    await click(app, inspector(app));
    await click(app, cell(app, '1,0'));
    expect(app.host.state.value.buildings).toEqual({ '1,-1': 'lodge', '0,1': 'nursery' });
  });

  it('takes the building down with Take down', async () => {
    const app = play(tended(), AT);
    await click(app, cell(app, '0,1'));
    await click(app, action(app, 'Take down'));
    expect(app.host.state.value.buildings).toEqual({ '1,-1': 'lodge' });
    expect(propolis(app.host.state.value)).toEqual({ used: 1, total: 2 });
    expect(marks(app)).toEqual({ '1,-1': 'lodge' });
    expect(actions(app)).toEqual(['Beeline']);
  });

  it('draws Move disabled when no move is permitted: every held cell but the Heart built on', async () => {
    // Past the propolis, a shape play can't reach: a building on every held cell but the Heart.
    const s = tended();
    const held = Object.keys(s.map.cells).filter((key) => key !== HEART && s.map.cells[key]!.side === 'hive');
    const full = { ...s, buildings: Object.fromEntries(held.map((key) => [key, 'lodge' as const])) };
    const app = play(full, AT);
    await click(app, cell(app, '0,1'));
    expect(action(app, 'Move')?.hasAttribute('disabled')).toBe(true);
    await click(app, action(app, 'Move'));
    expect(action(app, 'Move')?.getAttribute('aria-pressed')).toBe('false');
  });

  it('offers neither in focus', async () => {
    const app = play(focusingPlaced(pointed(), [['lodge', '1,-1'], ['nursery', '0,1']], 50), 0);
    app.pass(AT - 1000);
    expect(app.host.state.value.session.mode).toBe('focus');
    expect(app.host.state.value.buildings['0,1']).toBe('nursery');
    await click(app, cell(app, '0,1'));
    expect(inspector(app)).not.toBeNull();
    expect(actions(app)).toEqual([]);
  });
});

describe('the Inspector’s slot (DESIGN.md, The No-Shift Rule)', () => {
  it('is on the hive screen with nothing selected, empty, and a second click on the cell inspected clears it', async () => {
    const app = play(tended(), AT);
    expect(inspector(app)?.getAttribute('data-empty')).toBe('true');
    expect(inspector(app)?.childElementCount).toBe(0);
    await click(app, cell(app, HEART));
    expect(app.selected.value).toBe(HEART);
    expect(inspector(app)?.hasAttribute('data-empty')).toBe(false);
    await click(app, cell(app, HEART));
    expect(app.selected.value).toBeNull();
    expect(inspector(app)?.getAttribute('data-empty')).toBe('true');
  });

  it('keeps a move armed from clearing it: a click on the building’s own cell spends the pick and keeps it inspected', async () => {
    const app = play(tended(), AT);
    await click(app, cell(app, '1,-1'));
    await click(app, action(app, 'Move'));
    await click(app, cell(app, '1,-1'));
    expect(app.selected.value).toBe('1,-1');
    expect(action(app, 'Move')?.getAttribute('aria-pressed')).toBe('false');
  });
});
