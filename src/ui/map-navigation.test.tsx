// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { heartOf, initialState, mapCells, shellOf, type Action, type GameState } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { centre } from './geometry';

/** The App for `state`, its Opening seen, with every action it dispatches recorded. */
function draw(state: GameState) {
  const root = document.createElement('div');
  document.body.append(root);
  const dispatched: Action[] = [];
  render(
    <App
      state={signal(state)}
      dispatch={(a) => dispatched.push(a)}
      now={() => 0}
      view={signal<View>('hive')}
      selected={signal<string | null>(null)}
      saves={{ exportText: () => '', importText: () => true, clearSave: () => {} }}
    />,
    root,
  );
  return { root, dispatched };
}

const seen = (s: GameState) => acted(s, { type: 'seeOpening', at: 0 });
const tending = () => seen(initialState(5));
const focus = () => acted(tending(), { type: 'beginFocus', habit: null, minutes: 50, at: 0 });
const paused = () => acted(focus(), { type: 'pause', at: 60_000 });

const map = (root: Element) => root.querySelector<SVGSVGElement>('svg.map')!;
const view = (root: Element): number[] => map(root).getAttribute('viewBox')!.split(' ').map(Number);
const fitButton = (root: Element) => [...root.querySelectorAll<HTMLButtonElement>('.map-tools button')].find((b) => b.textContent?.trim() === 'Fit')!;
/** The Inspector filled with a cell; it is always on screen, empty while nothing is selected (#299). */
const inspector = (root: Element) => root.querySelector('[aria-label="Inspector"]:not([data-empty])');
const settle = () => new Promise((r) => setTimeout(r, 30));

const pointer = (target: Element, type: string, x: number, y: number) =>
  target.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, button: 0, pointerType: 'mouse' }));
/** A press on `target` from (100, 100), moved by `dx`, released, and the click the browser then sends. */
function press(target: Element, dx: number) {
  pointer(target, 'pointerdown', 100, 100);
  pointer(target, 'pointermove', 100 + dx, 100);
  pointer(target, 'pointerup', 100 + dx, 100);
  target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
}
async function wheel(root: Element, deltaY: number) {
  map(root).dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY }));
  await settle();
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('the map opens fitted (#298)', () => {
  it("frames the shell's whole ground, her heart in view", () => {
    const s = tending();
    const { root } = draw(s);
    const [x, y, w, h] = view(root) as [number, number, number, number];
    const shell = shellOf(s);
    for (const p of mapCells(shell)) {
      const c = centre(p);
      expect(c.x > x && c.x < x + w && c.y > y && c.y < y + h, p.key).toBe(true);
    }
    expect(root.querySelector(`[data-cell="${heartOf(shell)}"] .shell-heart`)).not.toBeNull();
  });
});

describe('a click or a drag on the map (#298)', () => {
  it('a press that barely moves is a click on the cell', async () => {
    const { root } = draw(tending());
    press(root.querySelector('[data-cell="1,0"] .ground')!, 3);
    await settle();
    expect(inspector(root)).not.toBeNull();
  });

  it('a drag past 5px pans and never counts as a click on a cell', async () => {
    const { root, dispatched } = draw(tending());
    await wheel(root, -100);
    const before = view(root);
    press(root.querySelector('[data-cell="1,0"] .ground')!, 40);
    await settle();
    expect(inspector(root)).toBeNull();
    expect(view(root)[0]).toBeLessThan(before[0]!);
    expect(dispatched).toEqual([]);
  });
});

describe('zoom, pan and Fit in every mode (#298)', () => {
  for (const [mode, state] of [
    ['tending', tending],
    ['focus', focus],
    ['a paused focus', paused],
  ] as const) {
    it(`zooms with the wheel and fits again with Fit, in ${mode}, dispatching nothing`, async () => {
      const { root, dispatched } = draw(state());
      const fitted = view(root);
      await wheel(root, -100);
      const zoomed = view(root);
      expect(zoomed[2]).toBeLessThan(fitted[2]!);
      press(map(root), 30);
      await settle();
      expect(fitButton(root).disabled).toBe(false);
      fitButton(root).click();
      await vi.waitFor(() => expect(view(root)).toEqual(fitted));
      expect(dispatched).toEqual([]);
    });
  }
});
