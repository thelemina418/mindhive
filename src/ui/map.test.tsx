// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { depthOf, initialState, type Cell, type GameState } from '../engine/engine';
import { D } from '../engine/num';
import { acted } from '../engine/cadence.test-helper';
import { broodOf, LILITH_HEART } from '../engine/ground.test-helper';

/** Draws the App for `state`, its Opening seen, into a fresh container. */
function draw(state: GameState) {
  const root = document.createElement('div');
  document.body.append(root);
  const selected = signal<string | null>(null);
  render(
    <App
      state={signal(acted(state, { type: 'seeOpening', at: 0 }))}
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
/** The Inspector's lines (none while it is empty), or null while it is not shown. */
const inspector = (root: HTMLElement) => {
  const aside = root.querySelector('[aria-label="Inspector"]');
  return aside ? [...aside.querySelectorAll('p')].map((p) => p.textContent) : null;
};
const ledger = (root: HTMLElement) => [...root.querySelectorAll('.ledger')].map((p) => p.textContent);
const click = async (el: Element) => {
  el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  await Promise.resolve();
};

/** `state` with a brood of `bees`, on ground no play reaches with it: below the 400 a new game starts with, or more on ground the hive would have grown from by then. */
const withBrood = (state: GameState, bees: number): GameState => ({ ...state, hive: { ...state.hive, ...broodOf(bees) } });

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
    expect(root.querySelectorAll('.shell-heart')).toHaveLength(1);
    expect(cellAt(root, LILITH_HEART).querySelector('.shell-heart')).not.toBeNull();
  });

  it('shows the Inspector empty until a cell is clicked, then its side · depth · deposit line', async () => {
    const root = draw(withCells({ '2,1': { yield: 4 }, '1,0': { yield: 8 } }));
    expect(inspector(root)).toEqual([]);
    await click(cellAt(root, '2,1'));
    expect(inspector(root)).toEqual(['Lilith · depth 3 · deposit ×4', 'Hold 7\u2009812 / 7\u2009812 · recovers 15.6/s']);
    await click(cellAt(root, '1,0'));
    // 140 soldiers over the hive's three front cells: recovery 0.3 × (1 + 140/3/3) = 4.97/s; 1,0 pressed by three depth-2 cells, 3 × 0.1203/s.
    expect(inspector(root)).toEqual(['The hive · depth 1 · deposit ×8', '4 workers · 0.96 honey/s', 'Hold 100 · pressed 0.3/s · recovers 4.9/s']);
  });

  it('names no deposit on a ×1 cell, and names both hearts', async () => {
    const root = draw(withCells({ '4,1': { yield: 1 } }));
    await click(cellAt(root, '4,1'));
    expect(inspector(root)).toEqual(['Lilith · depth 5', 'Hold 12\u2009207 / 12\u2009207 · recovers 24.4/s']);
    await click(cellAt(root, LILITH_HEART));
    expect(inspector(root)?.[0]).toBe('Lilith’s heart · depth 14');
    await click(cellAt(root, '0,0'));
    // 400 bees: 260 workers, 16 posted, 244 waiting at the Heart.
    expect(inspector(root)).toEqual(['The Heart · depth 0', '4 workers · 0.12 honey/s · 244 waiting']);
  });

  it('shows a held cell’s posted workers and their honey, none on one with no post', async () => {
    // 20 bees: 13 workers. The ×4 cell 1,-1 takes 4 first, then 0,0, 0,1 and 1,0 by key: 4, 4, 1.
    const root = draw(withBrood(withCells({ '1,-1': { yield: 4 } }), 20));
    await click(cellAt(root, '1,-1'));
    expect(inspector(root)!.slice(0, 2)).toEqual(['The hive · depth 1 · deposit ×4', '4 workers · 0.48 honey/s']);
    await click(cellAt(root, '1,0'));
    expect(inspector(root)!.slice(0, 2)).toEqual(['The hive · depth 1', '1 worker · 0.03 honey/s']);
    // Broods below the 400 a new game starts with: no play reaches them.
    const crowded = draw({ ...initialState(3), hive: { ...initialState().hive, ...broodOf(5) } });
    await click(cellAt(crowded, '1,0'));
    expect(inspector(crowded)!.slice(0, 2)).toEqual(['The hive · depth 1', '0 workers · 0.00 honey/s']);
    // 100 bees: 65 workers, 16 posted, 49 waiting at the Heart.
    const full = draw({ ...initialState(3), hive: { ...initialState().hive, ...broodOf(100) } });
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
    // A brood below the 400 a new game starts with: no play reaches it.
    const s = { ...initialState(3), honey: D(12_480.7), hive: { ...initialState().hive, ...broodOf(61.9) } };
    // 61 bees: 21 soldiers, 40 workers; four ×1 cells post 16 of them, 0.48 honey/s.
    expect(ledger(draw(s))).toEqual(['Honey · 12\u2009480 · +0.4/s', 'Bees · 61 · 40 workers · 21 soldiers', 'Holding']);
  });

  it('reads the front’s word third', () => {
    const s = { ...initialState(3), hive: { ...initialState().hive, played: 700, gained: 650 } };
    expect(ledger(draw(s))[2]).toBe('Advancing');
    expect(ledger(draw({ ...s, hive: { ...s.hive, gained: null, lost: 650 } }))[2]).toBe('Pushed back');
  });

  it('reads the rate as the posted workers make it', () => {
    const s = { ...withCells({ '1,0': { yield: 8 }, '1,-1': { yield: 8 } }), hive: { ...initialState().hive, ...broodOf(61) } };
    // 2 × 4 × 8 + 8 × 1 = 72 yields: 2.16 honey/s.
    expect(ledger(draw(s))[0]).toBe('Honey · 0 · +2.1/s');
  });
});

/** Every cell within depth 5 the hive's, and 6,0 (depth 6, ×4) at hold 2 211, with 100 bees: ground no play reaches from a new game. */
function deepFront(): GameState {
  const s = initialState(3);
  const cells: Record<string, Partial<Cell>> = {};
  for (const key of Object.keys(s.map.cells)) if (depthOf(key) <= 5) cells[key] = { side: 'hive', hold: D(100) };
  cells['6,0'] = { hold: D(2211.4), yield: 4 };
  return { ...withCells(cells), hive: { ...initialState().hive, ...broodOf(100) } };
}

describe('the contest (spec 02, Drawing it)', () => {
  it('draws the hold of every shell cell on the front as a mark round its rim, in the shell hue', () => {
    const root = draw(initialState(11));
    // The front of a new game: seven cells, all at full hold.
    expect(root.querySelectorAll('[data-cell].shell .rim')).toHaveLength(7);
    expect(cellAt(root, '2,0').querySelector('.rim')!.getAttribute('stroke-dasharray')).toBe('1 1');
    expect(cellAt(root, '3,0').querySelector('.rim')).toBeNull();
    const half = draw(withCells({ '2,0': { hold: D(3125) } }));
    expect(cellAt(half, '2,0').querySelector('.rim')!.getAttribute('stroke-dasharray')).toBe('0.5 1');
  });

  it('notches the struck cells from the first frame, by strike ÷ recovery', () => {
    // 200 bees, 70 soldiers, could hold all seven front cells; by key they strike -1,2 42/s,
    // 0,2 17.5/s and 1,-2 10.5/s, each recovering 12.5/s: ratios 3.4, 1.4 and 0.84.
    const root = draw(withBrood(initialState(11), 200));
    expect(cellAt(root, '-1,2').querySelectorAll('.notch')).toHaveLength(3);
    expect(cellAt(root, '0,2').querySelectorAll('.notch')).toHaveLength(2);
    expect(cellAt(root, '1,-2').querySelectorAll('.notch')).toHaveLength(1);
    expect(cellAt(root, '1,1').querySelectorAll('.notch')).toHaveLength(0);
    // And each of the hive's three front cells, pressed at most 0.36/s against 2.6/s: one cold notch.
    expect(root.querySelectorAll('.shell .notch')).toHaveLength(6);
    expect(root.querySelectorAll('.held .notch')).toHaveLength(3);
  });

  it('notches the same strikes fewer under Adamant, the ground recovering ×1.5 (spec 06, Vows)', () => {
    // As above, each cell recovering 18.75/s: ratios 2.24, 0.93 and 0.56.
    const root = draw({ ...withBrood(initialState(11), 200), vows: ['adamant'] });
    expect(cellAt(root, '-1,2').querySelectorAll('.notch')).toHaveLength(2);
    expect(cellAt(root, '0,2').querySelectorAll('.notch')).toHaveLength(1);
    expect(cellAt(root, '1,-2').querySelectorAll('.notch')).toHaveLength(1);
    expect(root.querySelectorAll('.shell .notch')).toHaveLength(4);
  });

  it('draws the hold of every hive cell on the front in the hive hue, notched by push back ÷ recovery', () => {
    expect(draw(initialState(11)).querySelectorAll('[data-cell].held .rim')).toHaveLength(3);
    // No bees: recovery 0.3/s. 1,0 is pressed by 2,-1 and 1,1 (0.12/s each): 0.24/s, ratio 0.8, one notch.
    // 2,0 at 50 is pressed 0.69/s (ratio 2.3): two. 4,0, deeper, is pressed 1.23/s (ratio 4.1): three.
    const s = withBrood(withCells({ '2,0': { side: 'hive', hold: D(50) }, '4,0': { side: 'hive', hold: D(100) } }), 0);
    const root = draw(s);
    expect(cellAt(root, '2,0').querySelector('.rim')!.getAttribute('stroke-dasharray')).toBe('0.5 1');
    expect(cellAt(root, '1,0').querySelectorAll('.notch')).toHaveLength(1);
    expect(cellAt(root, '2,0').querySelectorAll('.notch')).toHaveLength(2);
    expect(cellAt(root, '4,0').querySelectorAll('.notch')).toHaveLength(3);
    // The Heart is not on the front: it draws no hold.
    expect(cellAt(root, '0,0').querySelector('.rim')).toBeNull();
  });

  it('shows Lilith fallen once her heart is taken', () => {
    expect(draw(initialState(11)).querySelector('.shell-heart.fallen')).toBeNull();
    expect(draw(withCells({ [LILITH_HEART]: { side: 'hive', hold: D(100) } })).querySelector('.shell-heart.fallen')).not.toBeNull();
  });
});

describe('a shell cell in the Inspector (spec 02, Ledger and Inspector)', () => {
  it('reads its hold and recovery, the strike on it with when it falls, and its push back', async () => {
    // 200 bees: 70 soldiers could hold all seven front cells (pressed at most 0.69/s against
    // 0.3 × (1 + 70/4/3) = 2.05/s). -1,2, the nearest to falling, is struck 60%: 42/s. Full hold 6 250,
    // recovering 12.5/s: falls on strike ⌈(100 − 12.5) ÷ (42 − 12.5)⌉ = 3. Depth 2 presses 0.077 × 1.25² = 0.12/s.
    const root = draw(withBrood(withCells({ '-1,2': { hold: D(100), yield: 1 } }), 200));
    await click(cellAt(root, '-1,2'));
    expect(inspector(root)).toEqual(['Lilith · depth 2', 'Hold 100 / 6\u2009250 · recovers 12.5/s', 'Struck 42/s · falls in 0:03', 'Presses 0.1/s on the hive beside it']);
  });

  it('says when the strike won’t fell it, and why a cell it could not hold isn’t struck', async () => {
    // 20 bees: 7 soldiers strike only ground they could hold: -1,2 and 1,-2, on the map's edge, pressed
    // 0.27/s against 0.3 × (1 + 7/4/3) = 0.475/s recovery; the other five would be pressed 0.54–0.69/s.
    // 1,-2 is struck 25%, 1.75/s, against 12.5/s recovery.
    const root = draw(withBrood(initialState(3), 20));
    await click(cellAt(root, '1,-2'));
    expect(inspector(root)!.slice(1, 3)).toEqual(['Hold 6\u2009250 / 6\u2009250 · recovers 12.5/s', 'Struck 1.7/s · won’t fall']);
    // 2,0, taken, would be pressed 0.69/s against 0.475/s.
    await click(cellAt(root, '2,0'));
    expect(inspector(root)!.slice(1)).toEqual(['Hold 6\u2009250 / 6\u2009250 · recovers 12.5/s', 'Not struck · would fall back (pressed 0.6/s, recovers 0.4/s)', 'Presses 0.1/s on the hive beside it']);
    // Deep in the shell: no strike, no push back on the hive.
    await click(cellAt(root, '5,0'));
    expect(inspector(root)).toHaveLength(2);
  });

  it('says why a deep front cell isn’t struck', async () => {
    // No bees: recovery 0.3/s. 6,0 taken would be pressed by 7,0 7,-1 6,1 (depth 7, 0.367/s) and 6,-1 5,1 (depth 6, 0.294/s): 1.69/s.
    const root = draw({ ...deepFront(), hive: { ...initialState().hive, ...broodOf(0) } });
    await click(cellAt(root, '6,0'));
    expect(inspector(root)).toEqual([
      'Lilith · depth 6 · deposit ×4',
      'Hold 2\u2009211 / 15\u2009258 · recovers 30.5/s',
      'Not struck · would fall back (pressed 1.6/s, recovers 0.3/s)',
      'Presses 0.2/s on the hive beside it',
    ]);
  });

  it('shows at most five lines for any cell', async () => {
    const root = draw(deepFront());
    for (const key of ['0,0', '1,0', '6,0', '7,0', LILITH_HEART]) {
      await click(cellAt(root, key));
      expect(inspector(root)!.length).toBeLessThanOrEqual(5);
    }
  });
});
