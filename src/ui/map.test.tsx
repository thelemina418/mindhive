// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { initialState, LILITH_HEART, type Cell, type GameState } from '../engine/engine';
import { D } from '../engine/num';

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
/** The Inspector's lines, or null while it is not shown. */
const inspector = (root: HTMLElement) => {
  const aside = root.querySelector('[aria-label="Inspector"]');
  return aside ? [...aside.querySelectorAll('p')].map((p) => p.textContent) : null;
};
const ledger = (root: HTMLElement) => [...root.querySelectorAll('.ledger')].map((p) => p.textContent);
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
    expect(inspector(root)).toEqual(['Lilith · depth 3 · deposit ×4']);
    await click(cellAt(root, '1,0'));
    expect(inspector(root)).toEqual(['The hive · depth 1 · deposit ×8', '4 workers · 0.96 honey/s']);
  });

  it('names no deposit on a ×1 cell, and names both hearts', async () => {
    const root = draw(withCells({ '4,1': { yield: 1 } }));
    await click(cellAt(root, '4,1'));
    expect(inspector(root)).toEqual(['Lilith · depth 5']);
    await click(cellAt(root, LILITH_HEART));
    expect(inspector(root)).toEqual(['Lilith’s heart · depth 14']);
    await click(cellAt(root, '0,0'));
    expect(inspector(root)).toEqual(['The Heart · depth 0', '4 workers · 0.12 honey/s']);
  });

  it('shows a held cell’s posted workers and their honey, none on one with no post', async () => {
    // 20 bees: 13 workers. The ×4 cell 1,-1 takes 4 first, then 0,0, 0,1 and 1,0 by key: 4, 4, 1.
    const root = draw(withCells({ '1,-1': { yield: 4 } }));
    await click(cellAt(root, '1,-1'));
    expect(inspector(root)).toEqual(['The hive · depth 1 · deposit ×4', '4 workers · 0.48 honey/s']);
    await click(cellAt(root, '1,0'));
    expect(inspector(root)).toEqual(['The hive · depth 1', '1 worker · 0.03 honey/s']);
    const crowded = draw({ ...initialState(3), hive: { brood: 5, carry: 0 } });
    await click(cellAt(crowded, '1,0'));
    expect(inspector(crowded)).toEqual(['The hive · depth 1', '0 workers · 0.00 honey/s']);
    // 100 bees: 65 workers, 16 posted, 49 waiting at the Heart.
    const full = draw({ ...initialState(3), hive: { brood: 100, carry: 0 } });
    await click(cellAt(full, '0,0'));
    expect(inspector(full)).toEqual(['The Heart · depth 0', '4 workers · 0.12 honey/s · 49 waiting']);
  });

  it('has no tooltips', () => {
    const root = draw(initialState(11));
    expect(root.querySelectorAll('title, [title]')).toHaveLength(0);
  });
});

describe('the ledger (spec 02, Ledger and Inspector)', () => {
  it('reads honey with its rate, then bees by caste', () => {
    const s = { ...initialState(3), honey: D(12_480.7), hive: { brood: 61.9, carry: 0 } };
    // 61 bees: 21 soldiers, 40 workers; four ×1 cells post 16 of them, 0.48 honey/s.
    expect(ledger(draw(s))).toEqual(['Honey · 12\u2009480 · +0.4/s', 'Bees · 61 · 40 workers · 21 soldiers']);
  });

  it('reads the rate as the posted workers make it', () => {
    const s = { ...withCells({ '1,0': { yield: 8 }, '1,-1': { yield: 8 } }), hive: { brood: 61, carry: 0 } };
    // 2 × 4 × 8 + 8 × 1 = 72 yields: 2.16 honey/s.
    expect(ledger(draw(s))[0]).toBe('Honey · 0 · +2.1/s');
  });
});
