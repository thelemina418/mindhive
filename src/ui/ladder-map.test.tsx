// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { initialState, type GameState } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';

/** Draws the App for `state`, its Opening seen, into a fresh container. */
function draw(state: GameState) {
  const root = document.createElement('div');
  document.body.append(root);
  render(
    <App
      state={signal(acted(state, { type: 'seeOpening', at: 0 }))}
      dispatch={() => {}}
      now={() => 0}
      view={signal<View>('hive')}
      selected={signal<string | null>(null)}
      saves={{ exportText: () => '', importText: () => true, clearSave: () => {} }}
    />,
    root,
  );
  return root;
}

const cellAt = (root: HTMLElement, key: string) => root.querySelector<SVGElement>(`[data-cell="${key}"]`)!;
const click = async (el: Element) => {
  el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  await Promise.resolve();
};
/** The map's view box, as width and height in map units. */
const viewSize = (root: HTMLElement) => root.querySelector('svg.map')!.getAttribute('viewBox')!.split(' ').slice(2).map(Number);

afterEach(() => {
  document.body.innerHTML = '';
});

describe('a later shell on screen (spec 06, The map)', () => {
  it('draws Gha’agsheblah’s whole grid, 27 by 15, her heart marked at its last column', () => {
    const root = draw(initialState(11, 'ghagsheblah'));
    expect(root.querySelectorAll('[data-cell]')).toHaveLength(27 * 15);
    expect(root.querySelectorAll('[data-cell].held')).toHaveLength(4);
    expect(root.querySelectorAll('.shell-heart')).toHaveLength(1);
    expect(cellAt(root, '26,0').querySelector('.shell-heart')).not.toBeNull();
    expect(cellAt(root, '14,0').querySelector('.shell-heart')).toBeNull();
  });

  it('scales the larger grid into the same plate: a wider view box, drawn at the plate’s width', () => {
    const [lw, lh] = viewSize(draw(initialState(11)));
    const [gw, gh] = viewSize(draw(initialState(11, 'ghagsheblah')));
    expect(gw).toBeGreaterThan(lw!);
    expect(gh).toBeGreaterThan(lh!);
    // About as wide for its height as Lilith's, so the plate never scrolls to show it.
    expect(gw! / gh!).toBeCloseTo(lw! / lh!, 0);
    for (const svg of document.querySelectorAll('svg.map')) expect(svg.getAttribute('width')).toBeNull();
  });

  it('names the shell in the Inspector', async () => {
    const root = draw(initialState(11, 'ghagsheblah'));
    await click(cellAt(root, '26,0'));
    expect(root.querySelector('[aria-label="Inspector"] p')!.textContent).toBe("Gha'agsheblah’s heart · depth 26");
    await click(cellAt(root, '5,0'));
    expect(root.querySelector('[aria-label="Inspector"] p')!.textContent).toMatch(/^Gha'agsheblah · depth 5/);
  });
});
