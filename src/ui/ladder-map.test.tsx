// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { axialOf, heartOf, initialState, shellById, type GameState, type ShellId } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { WOUND } from './heartArt';
import { centre, R } from './geometry';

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
/** The map's view box, as x, y, width and height in map units. */
const viewBoxOf = (root: HTMLElement) => root.querySelector('svg.map')!.getAttribute('viewBox')!.split(' ').map(Number);
/** `shell`'s formation's bounds as the map fits them: its cells' centres, padded 1.2 cell radii, and the winding round its heart (`ShellMap.tsx`). */
const fitted = (shell: ShellId) => {
  const at = shellById(shell).formation.cells.map((key) => centre(axialOf(key)));
  const heart = centre(axialOf(heartOf(shellById(shell))));
  const pad = R * 1.2;
  const span = (axis: 'x' | 'y') => [Math.min(heart[axis] - WOUND, ...at.map((p) => p[axis] - pad)), Math.max(heart[axis] + WOUND, ...at.map((p) => p[axis] + pad))] as const;
  const [[left, right], [top, bottom]] = [span('x'), span('y')];
  return [left, top, right - left, bottom - top];
};

afterEach(() => {
  document.body.innerHTML = '';
});

describe('a later shell on screen (spec 06, The map)', () => {
  it('draws Gha’agsheblah’s whole formation, 101 cells and nothing on its gaps, the shell’s heart marked at the far tooth’s tip', () => {
    const root = draw(initialState(11, 'ghagsheblah'));
    expect(root.querySelectorAll('[data-cell]')).toHaveLength(101);
    expect(root.querySelectorAll('[data-cell].held')).toHaveLength(4);
    expect(root.querySelectorAll('.shell-heart')).toHaveLength(1);
    expect(heartOf(shellById('ghagsheblah'))).toBe('5,3');
    expect(cellAt(root, '5,3').querySelector('.shell-heart')).not.toBeNull();
    expect(cellAt(root, '14,0').querySelector('.shell-heart')).toBeNull();
    // Between the bar and the cup: a gap, drawn as nothing.
    expect(root.querySelector('[data-cell="1,2"]')).toBeNull();
  });

  it('fits each formation’s bounds into the same plate, drawn at the plate’s width', () => {
    const lilith = viewBoxOf(draw(initialState(11, 'lilith')));
    const ghagsheblah = viewBoxOf(draw(initialState(11, 'ghagsheblah')));
    fitted('lilith').forEach((n, i) => expect(lilith[i], `Lilith ${i}`).toBeCloseTo(n, 1));
    fitted('ghagsheblah').forEach((n, i) => expect(ghagsheblah[i], `Gha'agsheblah ${i}`).toBeCloseTo(n, 1));
    // The shell's larger formation is a larger view box, scaled into the plate, which never scrolls to show it.
    expect(ghagsheblah[2]! * ghagsheblah[3]!).toBeGreaterThan(lilith[2]! * lilith[3]!);
    for (const svg of document.querySelectorAll('svg.map')) expect(svg.getAttribute('width')).toBeNull();
  });

  it('gives the phone’s map box each formation’s own aspect (#319), the same however far the hive has taken the shell', () => {
    const aspect = (root: HTMLElement) => root.querySelector<SVGElement>('svg.map')!.style.getPropertyValue('--aspect');
    for (const shell of ['lilith', 'ghagsheblah'] as const) {
      const [, , w, h] = fitted(shell);
      expect(aspect(draw(initialState(11, shell))), shell).toBe(`${w!.toFixed(2)} / ${h!.toFixed(2)}`);
    }
    // Ground changing hands changes nothing about the box: only the shell does.
    const s = initialState(11, 'lilith');
    const taken = { ...s, map: { ...s.map, cells: { ...s.map.cells, '2,0': { ...s.map.cells['2,0']!, side: 'hive' as const } } } };
    expect(aspect(draw(taken))).toBe(aspect(draw(s)));
  });

  it('names the shell in the Inspector', async () => {
    const root = draw(initialState(11, 'ghagsheblah'));
    await click(cellAt(root, '5,3'));
    const card = () => [root.querySelector('[aria-label="Inspector"] .inspector-head')!.textContent, root.querySelector('[aria-label="Inspector"] .inspector-under')!.textContent];
    // The shell's heart by its name; a cell of the shell's with its name under its heading.
    expect(card()).toEqual(["Gha'agsheblah’s heart", 'depth 29']);
    await click(cellAt(root, '5,0'));
    expect(card()).toEqual(['Cell', "Gha'agsheblah’s · depth 5"]);
  });
});
