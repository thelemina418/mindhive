// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { initialState, LILITH_HEART, type Cell, type GameState } from '../engine/engine';

/** Draws the App for `state` into a fresh container. */
function draw(state: GameState) {
  const root = document.createElement('div');
  document.body.append(root);
  const selected = signal<string | null>(null);
  render(
    <App
      state={signal(state)}
      dispatch={() => {}}
      now={() => 0}
      view={signal<View>('hive')}
      selected={selected}
      saves={{ exportText: () => '', importText: () => true, clearSave: () => {} }}
    />,
    root,
  );
  return root;
}

const cellAt = (root: HTMLElement, key: string) => root.querySelector<SVGElement>(`[data-cell="${key}"]`)!;
const inspector = (root: HTMLElement) => root.querySelector('[aria-label="Inspector"]')?.textContent ?? null;
const click = async (el: Element) => {
  el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  await Promise.resolve();
};

/** A game whose map is set by hand: one deposit on the hive's ground no play reaches yet. */
function withCells(cells: Record<string, Partial<Cell>>): GameState {
  const s = initialState(3);
  const all = { ...s.map.cells };
  for (const [k, c] of Object.entries(cells)) all[k] = { ...all[k]!, ...c };
  return { ...s, map: { ...s.map, cells: all } };
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe("Lilith's map on screen (spec 02, Drawing it)", () => {
  it('draws all 135 cells, the hive’s ground engraved and the shell’s broken', () => {
    const root = draw(initialState(11));
    expect(root.querySelectorAll('[data-cell]')).toHaveLength(135);
    expect(root.querySelectorAll('[data-cell].held')).toHaveLength(4);
    expect(root.querySelectorAll('[data-cell].shell')).toHaveLength(131);
  });

  it('marks a deposit with one hatch for ×4 and two for ×8', () => {
    const root = draw(withCells({ '2,1': { yield: 4 }, '3,1': { yield: 8 }, '4,1': { yield: 1 } }));
    expect(cellAt(root, '2,1').querySelectorAll('.hatch')).toHaveLength(1);
    expect(cellAt(root, '3,1').querySelectorAll('.hatch')).toHaveLength(2);
    expect(cellAt(root, '4,1').querySelectorAll('.hatch')).toHaveLength(0);
    const s = initialState(11);
    const hatches = Object.values(s.map.cells).reduce((n, c) => n + (c.yield === 8 ? 2 : c.yield === 4 ? 1 : 0), 0);
    expect(draw(s).querySelectorAll('.hatch')).toHaveLength(hatches);
  });

  it('marks Lilith’s heart from the first frame', () => {
    const root = draw(initialState(11));
    expect(root.querySelectorAll('.lilith-heart')).toHaveLength(1);
    expect(cellAt(root, LILITH_HEART).querySelector('.lilith-heart')).not.toBeNull();
  });

  it('shows nothing in the Inspector until a cell is clicked, then its side · depth · deposit line', async () => {
    const root = draw(withCells({ '2,1': { yield: 4 }, '1,0': { yield: 8 } }));
    expect(inspector(root)).toBeNull();
    await click(cellAt(root, '2,1'));
    expect(inspector(root)).toBe('Lilith · depth 3 · deposit ×4');
    await click(cellAt(root, '1,0'));
    expect(inspector(root)).toBe('The hive · depth 1 · deposit ×8');
  });

  it('names no deposit on a ×1 cell, and names both hearts', async () => {
    const root = draw(withCells({ '4,1': { yield: 1 } }));
    await click(cellAt(root, '4,1'));
    expect(inspector(root)).toBe('Lilith · depth 5');
    await click(cellAt(root, LILITH_HEART));
    expect(inspector(root)).toBe('Lilith’s heart · depth 14');
    await click(cellAt(root, '0,0'));
    expect(inspector(root)).toBe('The Heart · depth 0');
  });

  it('has no tooltips', () => {
    const root = draw(initialState(11));
    expect(root.querySelectorAll('title, [title]')).toHaveLength(0);
  });
});
