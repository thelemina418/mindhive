// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { depthOf, initialState, LILITH_HEART, type Cell, type GameState } from '../engine/engine';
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
    expect(inspector(root)).toEqual(['Lilith · depth 3 · deposit ×4', 'Hold 1\u2009012 / 1\u2009012 · recovers 2/s']);
    await click(cellAt(root, '1,0'));
    expect(inspector(root)).toEqual(['The hive · depth 1 · deposit ×8', '4 workers · 0.96 honey/s']);
  });

  it('names no deposit on a ×1 cell, and names both hearts', async () => {
    const root = draw(withCells({ '4,1': { yield: 1 } }));
    await click(cellAt(root, '4,1'));
    expect(inspector(root)).toEqual(['Lilith · depth 5', 'Hold 2\u2009278 / 2\u2009278 · recovers 4.5/s']);
    await click(cellAt(root, LILITH_HEART));
    expect(inspector(root)?.[0]).toBe('Lilith’s heart · depth 14');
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

/** Every cell within depth 5 the hive's, and 6,0 (depth 6, ×4) at hold 2 211, with 100 bees. */
function deepFront(): GameState {
  const s = initialState(3);
  const cells: Record<string, Partial<Cell>> = {};
  for (const key of Object.keys(s.map.cells)) if (depthOf(key) <= 5) cells[key] = { side: 'hive', hold: D(100) };
  cells['6,0'] = { hold: D(2211.4), yield: 4 };
  return { ...withCells(cells), hive: { brood: 100, carry: 0 } };
}

describe('the contest (spec 02, Drawing it)', () => {
  it('draws the hold of every shell cell on the front as a mark round its rim, in the shell hue', () => {
    const root = draw(initialState(11));
    // The front of a new game: seven cells, all at full hold.
    expect(root.querySelectorAll('[data-cell].shell .rim')).toHaveLength(7);
    expect(cellAt(root, '2,0').querySelector('.rim')!.getAttribute('stroke-dasharray')).toBe('1 1');
    expect(cellAt(root, '3,0').querySelector('.rim')).toBeNull();
    const half = draw(withCells({ '2,0': { hold: D(337.5) } }));
    expect(cellAt(half, '2,0').querySelector('.rim')!.getAttribute('stroke-dasharray')).toBe('0.5 1');
  });

  it('notches the struck cells from the first frame, by strike ÷ recovery', () => {
    // 7 soldiers strike -1,2 4.2/s, 0,2 1.75/s and 1,-2 1.05/s, each recovering 1.35/s:
    // ratios 3.1, 1.3 and 0.78.
    const root = draw(initialState(11));
    expect(cellAt(root, '-1,2').querySelectorAll('.notch')).toHaveLength(3);
    expect(cellAt(root, '0,2').querySelectorAll('.notch')).toHaveLength(2);
    expect(cellAt(root, '1,-2').querySelectorAll('.notch')).toHaveLength(1);
    expect(root.querySelectorAll('.notch')).toHaveLength(6);
  });

  it('shows Lilith fallen once her heart is taken', () => {
    expect(draw(initialState(11)).querySelector('.lilith-heart.fallen')).toBeNull();
    expect(draw(withCells({ [LILITH_HEART]: { side: 'hive', hold: D(100) } })).querySelector('.lilith-heart.fallen')).not.toBeNull();
  });
});

describe('a shell cell in the Inspector (spec 02, Ledger and Inspector)', () => {
  it('reads its hold and recovery, and the strike on it with when it falls', async () => {
    // 35 soldiers; every front cell is depth 6, 6,0 the nearest to falling: struck 60%, 21/s.
    // Full hold 300 × 1.5^6 = 3 417.19, recovering 6.834/s: falls on strike ⌈(2 211.4 − 6.834) ÷ (21 − 6.834)⌉ = 156, 2:36.
    const root = draw(deepFront());
    await click(cellAt(root, '6,0'));
    expect(inspector(root)).toEqual(['Lilith · depth 6 · deposit ×4', 'Hold 2\u2009211 / 3\u2009417 · recovers 6.8/s', 'Struck 21/s · falls in 2:36']);
  });

  it('says when the strike won’t fell it, and shows no strike on a cell not struck', async () => {
    // 20 bees: 7 soldiers. 1,-2 is struck 15%, 1.05/s, against 1.35/s recovery; 2,0 isn't struck.
    const root = draw(initialState(3));
    await click(cellAt(root, '1,-2'));
    expect(inspector(root)!.slice(1)).toEqual(['Hold 675 / 675 · recovers 1.3/s', 'Struck 1/s · won’t fall']);
    await click(cellAt(root, '2,0'));
    expect(inspector(root)!.slice(1)).toEqual(['Hold 675 / 675 · recovers 1.3/s']);
  });

  it('shows at most five lines for any cell', async () => {
    const root = draw(deepFront());
    for (const key of ['0,0', '1,0', '6,0', '7,0', LILITH_HEART]) {
      await click(cellAt(root, key));
      expect(inspector(root)!.length).toBeLessThanOrEqual(5);
    }
  });
});
