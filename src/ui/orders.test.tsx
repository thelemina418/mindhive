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

const orders = (root: Element) => root.querySelector('[aria-label="Orders"]')!;
const readouts = (root: Element) => [...orders(root).querySelectorAll('.order')].map((p) => p.textContent?.replace(/\s+/g, ' ').trim());
const control = (root: Element, name: string) =>
  [...orders(root).querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') ?? b.textContent?.trim()) === name) ?? null;
const click = async (el: Element | null) => {
  if (!el) throw new Error('no such control');
  el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  await Promise.resolve();
};

afterEach(() => {
  document.body.innerHTML = '';
});

describe('the orders panel (spec 04, Orders)', () => {
  it('reads the caste mix, the push and the rally marker, the chosen push inset', () => {
    const { root } = play();
    expect(readouts(root)).toEqual(['Soldiers · 35% · strike 140/s', 'Push · wide · striking depth 2', 'Rally · none']);
    expect(control(root, 'wide')?.getAttribute('aria-pressed')).toBe('true');
    expect(control(root, 'heart')?.getAttribute('aria-pressed')).toBe('false');
  });

  it('changes the readouts in tending', async () => {
    const game = play();
    await click(control(game.root, 'More soldiers'));
    await click(control(game.root, 'More soldiers'));
    await click(control(game.root, 'Fewer soldiers'));
    await click(control(game.root, 'heart'));
    game.redraw();
    expect(game.host.state.value.orders).toEqual({ soldiers: 40, nurses: 0, push: 'heart', rally: null });
    expect(readouts(game.root)).toEqual(['Soldiers · 40% · strike 140/s', 'Push · heart · striking depth 2', 'Rally · none']);
    expect(control(game.root, 'heart')?.getAttribute('aria-pressed')).toBe('true');
  });

  it('draws every control disabled in focus, the readouts still live', async () => {
    const game = play();
    game.host.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 25, at: 0 });
    game.pass(1000);
    expect(game.host.state.value.session.mode).toBe('focus');
    const buttons = [...orders(game.root).querySelectorAll('button')];
    expect(buttons.map((b) => b.getAttribute('aria-label') ?? b.textContent?.trim())).toEqual(['Fewer soldiers', 'More soldiers', 'wide', 'deposits', 'heart']);
    for (const b of buttons) expect(b.disabled).toBe(true);
    await click(control(game.root, 'heart'));
    expect(game.host.state.value.orders.push).toBe('wide');
    expect(readouts(game.root)).toHaveLength(3);
  });

  it('refuses a share past 100%: More soldiers is drawn disabled there', async () => {
    const game = play();
    for (let i = 0; i < 13; i++) {
      await click(control(game.root, 'More soldiers'));
      game.redraw();
    }
    expect(game.host.state.value.orders.soldiers).toBe(100);
    expect((control(game.root, 'More soldiers') as HTMLButtonElement).disabled).toBe(true);
    expect((control(game.root, 'Fewer soldiers') as HTMLButtonElement).disabled).toBe(false);
  });
});
