// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { createHost } from './host';
import { advanceTo, apply, initialState } from '../engine/engine';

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
const readouts = (root: Element) => orders(root).flatMap((g) => [...g.querySelectorAll('.order')].map((p) => p.textContent?.replace(/\s+/g, ' ').trim()));
const control = (root: Element, name: string) => buttonsIn(root).find((b) => (b.getAttribute('aria-label') ?? b.textContent?.trim()) === name) ?? null;
const click = async (el: Element | null) => {
  if (!el) throw new Error('no such control');
  el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  await Promise.resolve();
};

afterEach(() => {
  document.body.innerHTML = '';
});

const tick = (root: Element) => root.querySelector<HTMLInputElement>('[aria-label="Bees"] input[type="checkbox"]')!;
const disabled = (root: Element, name: string) => (control(root, name) as HTMLButtonElement).disabled;

describe('the orders, the Bees and Front groups (spec 04, Orders; #368)', () => {
  it('reads the caste mix, the push and the rally marker, the chosen push inset', () => {
    const { root } = play();
    // 12 bees: 2 builders (their room is 4), and of the 10 left round(40% × 10) = 4 soldiers, 6 workers; four held cells
    // of room 4 each: 16. The 4 strike 1,1 across one edge, from a cell at warmth 0.7: 2.8/s (#341).
    expect(readouts(root)).toEqual(['Soldiers · 40% · 4 · strike 2.8/s', 'Workers · 6 · room 16', 'Builders · 2 · room 4', 'Builders hatched to · all its room', 'Push · wide · striking depth 2', 'Rally · none']);
    expect(tick(root).checked).toBe(true);
    expect(control(root, 'wide')?.getAttribute('aria-pressed')).toBe('true');
    expect(control(root, 'heart')?.getAttribute('aria-pressed')).toBe('false');
  });

  it('heads each caste’s row with its map mark: a dart for the soldiers, a dot for the workers, a diamond for the builders', () => {
    const { root } = play();
    const marked = [...root.querySelectorAll('[aria-label="Bees"] .order')].map((p) => [p.querySelector('.name')?.textContent, p.querySelector('.name .caste-mark')?.getAttribute('data-caste') ?? null]);
    expect(marked).toEqual([
      ['Soldiers', 'soldier'],
      ['Workers', 'worker'],
      ['Builders', 'builder'],
      ['Builders hatched to', null],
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
    expect(game.host.state.value.orders).toEqual({ soldiers: 50, onlyUsable: true, nurses: 'all', builders: 'all', first: 'nurses', push: 'heart', rally: null, buildUp: [], train: true, keep: 'all' });
    // 50% of the 10 bees not kept: 5 soldiers, 5 workers, at once. The strike line reads the lead's: 4 across its edge at
    // warmth 0.7, 2.8/s; the fifth can't beat the next cell's recovery alone (#341).
    expect(readouts(game.root)).toEqual(['Soldiers · 50% · 5 · strike 2.8/s', 'Workers · 5 · room 16', 'Builders · 2 · room 4', 'Builders hatched to · all its room', 'Push · heart · striking depth 2', 'Rally · none']);
    expect(control(game.root, 'heart')?.getAttribute('aria-pressed')).toBe('true');
  });

  it('draws every control disabled in focus, the readouts still live', async () => {
    const game = play();
    game.host.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 25, at: 0 });
    game.pass(1000);
    expect(game.host.state.value.session.mode).toBe('focus');
    const buttons = buttonsIn(game.root);
    expect(buttons.map((b) => b.getAttribute('aria-label') ?? b.textContent?.trim())).toEqual([
      'Fewer soldiers',
      'More soldiers',
      'Fewer builders',
      'More builders',
      'Hatch fewer builders',
      'Hatch more builders',
      'all its room',
      'wide',
      'deposits',
      'heart',
    ]);
    expect(tick(game.root).disabled).toBe(true);
    for (const b of buttons) expect(b.disabled, b.getAttribute('aria-label') ?? b.textContent?.trim()).toBe(true);
    await click(control(game.root, 'heart'));
    await click(control(game.root, 'More builders'));
    expect(game.host.state.value.orders.push).toBe('wide');
    expect(game.host.state.value.hive.builders).toBe(2);
    expect(readouts(game.root)).toHaveLength(6);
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

describe('the builders’ rows (spec 04, The tended hive, Orders)', () => {
  it('moves bees to and from the builders by hand, and refuses a move past their room', async () => {
    const game = play();
    await click(control(game.root, 'More builders'));
    game.redraw();
    // 3 builders; of the 9 left round(40% × 9) = 4 soldiers, 5 workers.
    expect(game.host.state.value.hive.builders).toBe(3);
    expect(readouts(game.root).slice(0, 3)).toEqual(['Soldiers · 40% · 4 · strike 2.8/s', 'Workers · 5 · room 16', 'Builders · 3 · room 4']);
    await click(control(game.root, 'More builders'));
    game.redraw();
    // 4 builders fill their room of 4: one more is refused.
    expect(readouts(game.root)[2]).toBe('Builders · 4 · room 4');
    expect(disabled(game.root, 'More builders')).toBe(true);
    await click(control(game.root, 'More builders'));
    game.redraw();
    expect(game.host.state.value.hive.builders).toBe(4);
    await click(control(game.root, 'Fewer builders'));
    game.redraw();
    expect(game.host.state.value.hive.builders).toBe(3);
    expect(readouts(game.root)[2]).toBe('Builders · 3 · room 4');
    // Moving bees by hand leaves what they are hatched to.
    expect(game.host.state.value.orders.builders).toBe('all');
  });

  it('sets the number hatched as builders with Hatch fewer and Hatch more builders, and all its room', async () => {
    const game = play();
    // From all its room, 4, one fewer is 3.
    expect(control(game.root, 'all its room')?.getAttribute('aria-pressed')).toBe('true');
    expect(disabled(game.root, 'Hatch more builders')).toBe(true);
    await click(control(game.root, 'Hatch fewer builders'));
    game.redraw();
    expect(game.host.state.value.orders.builders).toBe(3);
    expect(readouts(game.root)[3]).toBe('Builders hatched to · 3');
    expect(control(game.root, 'all its room')?.getAttribute('aria-pressed')).toBe('false');
    await click(control(game.root, 'Hatch more builders'));
    game.redraw();
    // 4, the room: no more than it.
    expect(game.host.state.value.orders.builders).toBe(4);
    expect(disabled(game.root, 'Hatch more builders')).toBe(true);
    await click(control(game.root, 'all its room'));
    game.redraw();
    expect(game.host.state.value.orders.builders).toBe('all');
    expect(readouts(game.root)[3]).toBe('Builders hatched to · all its room');
    expect(control(game.root, 'all its room')?.getAttribute('aria-pressed')).toBe('true');
  });

  it('turns “No more soldiers than the front can use” off and on with its tick box', async () => {
    const game = play();
    expect(tick(game.root).checked).toBe(true);
    await click(tick(game.root));
    game.redraw();
    expect(game.host.state.value.orders.onlyUsable).toBe(false);
    expect(tick(game.root).checked).toBe(false);
    await click(tick(game.root));
    game.redraw();
    expect(game.host.state.value.orders.onlyUsable).toBe(true);
    expect(tick(game.root).checked).toBe(true);
  });
});
