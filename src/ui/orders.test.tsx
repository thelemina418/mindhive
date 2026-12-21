// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { createHost } from './host';
import { advanceTo, apply, initialState } from '../engine/engine';
import { barOf, rowReads, slide } from './mark-rows.test-helper';

/** The App drawn through a host on a fake clock, on the first screen with a Writing habit (h1). */
function play() {
  let t = 0;
  const seen = apply(apply(advanceTo(initialState(), 0), { type: 'seeOpening', at: 0 }), { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 });
  const host = createHost(seen, t);
  const root = document.createElement('div');
  document.body.append(root);
  const draw = () =>
    render(
      <App
        state={host.state}
        dispatch={host.dispatch}
        now={() => t}
        view={signal<View>('hive')}
        selected={signal<string | null>(null)}
        saves={{ exportText: () => '', importText: () => true, clearSave: () => {} }}
      />,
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
    redraw: draw,
  };
}

/** The orders: the panel's Bees group, then its Front group (#368). */
const orders = (root: Element) => [...root.querySelectorAll('.panel > [aria-label="Bees"], .panel > [aria-label="Front"]')];
const buttonsIn = (root: Element) => orders(root).flatMap((g) => [...g.querySelectorAll('button')]);
const readouts = (root: Element) => orders(root).flatMap((g) => rowReads(g));
const rowOf = (root: Element, name: string) => root.querySelector(`.panel .mark-row[data-row="${name}"]`);
const control = (root: Element, name: string) => buttonsIn(root).find((b) => (b.getAttribute('aria-label') ?? b.textContent?.trim()) === name) ?? null;
const click = async (el: Element | null) => {
  if (!el) throw new Error('no such control');
  el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  await Promise.resolve();
};

afterEach(() => {
  document.body.innerHTML = '';
});

/** The toggle after the soldiers' name: no more soldiers than the front can use. */
const stop = (root: Element) => control(root, 'No more soldiers than the front can use')!;
/** The tick on the builders' bar: what they are hatched to. */
const hatched = (root: Element) => root.querySelector<HTMLInputElement>('[aria-label="Bees"] input[aria-label="Builders hatched to"]')!;
const disabled = (root: Element, name: string) => (control(root, name) as HTMLButtonElement).disabled;

describe('the orders, the Bees and Front groups (spec 04, Orders; ADR 0025, #383)', () => {
  it('reads the caste mix and the aim in rows of marks and bars, the aim in effect filled', () => {
    const { root } = play();
    // 12 bees: 2 builders (their room is 4), and of the 10 left round(40% × 10) = 4 soldiers, 6 workers; four held cells
    // of room 4 each: 16. The 4 strike 1,1 across one edge, from a cell at warmth 0.7: 2.8/s (#341).
    expect(readouts(root)).toEqual(['Soldiers · 40% · 4 · strike 2.8/s · the front can use 38', 'Workers · 6 · room 16', 'Builders · 2 · room 4 · hatched to all its room', 'Aim · wide · striking depth 2']);
    expect(stop(root).getAttribute('aria-pressed')).toBe('true');
    expect(control(root, 'wide')?.getAttribute('aria-pressed')).toBe('true');
    expect(control(root, 'heart')?.getAttribute('aria-pressed')).toBe('false');
    // No sentence is left in either group: every row is its name, its count and its controls.
    expect(orders(root).flatMap((g) => [...g.querySelectorAll('.order, label, input[type="checkbox"]')])).toEqual([]);
  });

  it('heads Bees with one mix bar: every bee by caste, each segment its caste’s mark and count', () => {
    const { root } = play();
    const mix = root.querySelector('[aria-label="Bees"] .mix')!;
    expect(mix.getAttribute('aria-label')).toBe('Bees · 12 · soldiers 4, workers 6, builders 2');
    expect([...mix.querySelectorAll('.mix-seg')].map((seg) => [seg.getAttribute('data-caste'), seg.textContent, seg.querySelector('.caste-mark')?.getAttribute('data-caste'), (seg as HTMLElement).style.flexGrow])).toEqual([
      ['soldiers', '4', 'soldier', '4'],
      ['workers', '6', 'worker', '6'],
      ['builders', '2', 'builder', '2'],
    ]);
  });

  it('gives each caste one row: its map mark, its name, a bar of its count against its room, its count, and its steps but for the workers', () => {
    const { root } = play();
    const rows = [...root.querySelectorAll('[aria-label="Bees"] .mark-row')].map((row) => ({
      mark: row.querySelector('.mark .caste-mark')?.getAttribute('data-caste'),
      name: row.querySelector('.name')?.firstChild?.textContent,
      count: row.querySelector('.count')?.textContent,
      fill: barOf(row).fill,
      steps: [...row.querySelectorAll('.steps button')].map((b) => b.getAttribute('aria-label')),
    }));
    expect(rows).toEqual([
      // 4 soldiers of the 10 workers and soldiers.
      { mark: 'soldier', name: 'Soldiers', count: '4 40%', fill: 40, steps: ['Fewer soldiers', 'More soldiers'] },
      { mark: 'worker', name: 'Workers', count: '6 / 16', fill: 38, steps: [] },
      { mark: 'builder', name: 'Builders', count: '2 / 4', fill: 50, steps: ['Fewer builders', 'More builders'] },
    ]);
    // Drawn, never read out: the row's name says the caste.
    for (const mark of root.querySelectorAll('.caste-mark')) expect(mark.getAttribute('aria-hidden')).toBe('true');
  });

  it('changes the readouts in tending', async () => {
    const game = play();
    await click(control(game.root, 'More soldiers'));
    await click(control(game.root, 'More soldiers'));
    await click(control(game.root, 'More soldiers'));
    await click(control(game.root, 'Fewer soldiers'));
    await click(control(game.root, 'heart'));
    game.redraw();
    expect(game.host.state.value.orders).toEqual({ soldiers: 50, onlyUsable: true, nurses: 'all', builders: 'all', first: 'nurses', aim: 'heart', beeline: null, buildUp: [], train: true, keep: 'all' });
    // 50% of the 10 bees not kept: 5 soldiers, 5 workers, at once. The strike line reads the lead's: 4 across its edge at
    // warmth 0.7, 2.8/s; the fifth can't beat the next cell's recovery alone (#341).
    expect(readouts(game.root)).toEqual(['Soldiers · 50% · 5 · strike 2.8/s · the front can use 38', 'Workers · 5 · room 16', 'Builders · 2 · room 4 · hatched to all its room', 'Aim · heart · striking depth 2']);
    expect(control(game.root, 'heart')?.getAttribute('aria-pressed')).toBe('true');
  });

  it('draws no control of an order in focus: the rows stay, their bars live and what was chosen read in its place, and the orders wait for tending (ADR 0025, #386)', () => {
    const game = play();
    const rows = () => [...game.root.querySelectorAll('.column .panel .mark-row')].map((r) => r.getAttribute('data-row') ?? r.className);
    const tending = rows();
    expect(game.root.querySelector('.column .panel .tick-range')).not.toBeNull();
    game.host.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 25, at: 0 });
    game.pass(1000);
    expect(game.host.state.value.session.mode).toBe('focus');
    expect(buttonsIn(game.root)).toEqual([]);
    expect(game.root.querySelectorAll('.column .panel :is(button, input, select)')).toHaveLength(0);
    // The same rows in the same order, each still read in full.
    expect(rows()).toEqual(tending);
    expect(readouts(game.root)[0]).toMatch(/^Soldiers · 40% · /);
    // The aim in effect is one word where its choices were; what a kept caste is hatched to is a tick drawn on its bar.
    expect(game.root.querySelector('.panel .aim-row .choice')?.textContent).toBe('wide');
    expect(game.root.querySelector('.panel .aim-row .choice')?.getAttribute('aria-label')).toMatch(/^Aim · wide · /);
    expect(rowOf(game.root, 'builders')?.querySelector<HTMLElement>('.bar .tick')?.style.left).toBe('100.00%');
    expect(rowOf(game.root, 'soldiers')?.querySelector('.steps')?.children).toHaveLength(0);
    // The engine refuses an order sent in focus all the same.
    game.host.dispatch({ type: 'setAim', aim: 'heart', at: 1000 });
    expect(game.host.state.value.orders.aim).toBe('wide');
  });

  it('refuses a share past 100%: More soldiers is drawn disabled there', async () => {
    const game = play();
    for (let i = 0; i < 13; i++) {
      await click(control(game.root, 'More soldiers'));
      game.redraw();
    }
    expect(game.host.state.value.orders.soldiers).toBe(100);
    expect(disabled(game.root, 'More soldiers')).toBe(true);
    expect(disabled(game.root, 'Fewer soldiers')).toBe(false);
  });
});

describe('the builders’ row (spec 04, The tended hive, Orders)', () => {
  it('moves bees to and from the builders by hand, and refuses a move past their room', async () => {
    const game = play();
    await click(control(game.root, 'More builders'));
    game.redraw();
    // 3 builders; of the 9 left round(40% × 9) = 4 soldiers, 5 workers.
    expect(game.host.state.value.hive.builders).toBe(3);
    expect(readouts(game.root).slice(1, 3)).toEqual(['Workers · 5 · room 16', 'Builders · 3 · room 4 · hatched to all its room']);
    expect(barOf(rowOf(game.root, 'builders')).fill).toBe(75);
    await click(control(game.root, 'More builders'));
    game.redraw();
    // 4 builders fill their room of 4: one more is refused.
    expect(rowOf(game.root, 'builders')?.querySelector('.count')?.textContent).toBe('4 / 4');
    expect(disabled(game.root, 'More builders')).toBe(true);
    await click(control(game.root, 'More builders'));
    game.redraw();
    expect(game.host.state.value.hive.builders).toBe(4);
    await click(control(game.root, 'Fewer builders'));
    game.redraw();
    expect(game.host.state.value.hive.builders).toBe(3);
    expect(rowOf(game.root, 'builders')?.querySelector('.count')?.textContent).toBe('3 / 4');
    // Moving bees by hand leaves what they are hatched to.
    expect(game.host.state.value.orders.builders).toBe('all');
  });

  it('sets the number hatched as builders with the tick on their bar, a slider with a name, and all its room at the bar’s end', async () => {
    const game = play();
    // All its room, 4: the tick stands at the bar's end, and says so.
    expect([hatched(game.root).min, hatched(game.root).max, hatched(game.root).value]).toEqual(['0', '4', '4']);
    expect(hatched(game.root).getAttribute('aria-valuetext')).toBe('all its room');
    await slide(hatched(game.root), 3);
    game.redraw();
    expect(game.host.state.value.orders.builders).toBe(3);
    expect(readouts(game.root)[2]).toBe('Builders · 2 · room 4 · hatched to 3');
    expect(hatched(game.root).value).toBe('3');
    expect(hatched(game.root).getAttribute('aria-valuetext')).toBe('3');
    await slide(hatched(game.root), 0);
    game.redraw();
    expect(game.host.state.value.orders.builders).toBe(0);
    // Stepped to the bar's end, it is all the room again, not the number the room is now.
    await slide(hatched(game.root), 4);
    game.redraw();
    expect(game.host.state.value.orders.builders).toBe('all');
    expect(hatched(game.root).getAttribute('aria-valuetext')).toBe('all its room');
  });

  it('notches the soldiers’ bar at what the front can use, and stops the share there with the toggle after their name', async () => {
    const game = play();
    // 4 soldiers of 10, the share asked for 40%; the front can use 38, more than there are, so the notch stands at the bar's end.
    expect(barOf(rowOf(game.root, 'soldiers'))).toEqual({ fill: 40, asked: 40, notch: 100 });
    expect(stop(game.root).getAttribute('aria-pressed')).toBe('true');
    await click(stop(game.root));
    game.redraw();
    expect(game.host.state.value.orders.onlyUsable).toBe(false);
    expect(stop(game.root).getAttribute('aria-pressed')).toBe('false');
    await click(stop(game.root));
    game.redraw();
    expect(game.host.state.value.orders.onlyUsable).toBe(true);
    expect(stop(game.root).getAttribute('aria-pressed')).toBe('true');
  });
});
