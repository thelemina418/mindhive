// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { depthOf, initialState, type Cell, type GameState } from '../engine/engine';
import { D } from '../engine/num';
import { acted } from '../engine/cadence.test-helper';
import { broodOf, LILITH, LILITH_HEART } from '../engine/ground.test-helper';
import { inspectorText } from './inspector.test-helper';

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
const inspector = (root: HTMLElement) => inspectorText(root);
const ledger = (root: HTMLElement) => [...root.querySelectorAll('.ledger')].map((p) => p.textContent);
const click = async (el: Element) => {
  el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  await Promise.resolve();
};

/** `state` with a brood of `bees`, on ground no play reaches with it: below the 400 a new game starts with, or more on ground the hive would have grown from by then. */
const withBrood = (state: GameState, bees: number): GameState => ({ ...state, hive: { ...state.hive, ...broodOf(bees) } });

/** A game whose map is set by hand: one deposit on the hive's ground no play reaches yet. */
function withCells(cells: Record<string, Partial<Cell>>): GameState {
  const s = initialState(3, 'lilith');
  const all = { ...s.map.cells };
  for (const [k, c] of Object.entries(cells)) all[k] = { ...all[k]!, ...c };
  return { ...s, map: { ...s.map, cells: all } };
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe("Lilith's map on screen (spec 02, Drawing it)", () => {
  it('draws all 58 cells of her formation, the hive’s ground as comb and the shell’s as one mass, and nothing on a gap', () => {
    const root = draw(initialState(11, 'lilith'));
    expect(root.querySelectorAll('[data-cell]')).toHaveLength(58);
    expect(root.querySelectorAll('[data-cell].held')).toHaveLength(4);
    expect(root.querySelectorAll('[data-cell].shell')).toHaveLength(54);
    // The slit's gaps (spec 02, Formations): no cell, no fill, nothing to click.
    for (const gap of ['3,0', '4,0', '4,-1', '3,1']) expect(root.querySelector(`[data-cell="${gap}"]`), gap).toBeNull();
  });

  it('pits a deposit, three for ×4 and six for ×8', () => {
    const root = draw(withCells({ '2,1': { yield: 4 }, '2,2': { yield: 8 }, '4,1': { yield: 1 } }));
    expect(cellAt(root, '2,1').querySelectorAll('.pit')).toHaveLength(3);
    expect(cellAt(root, '2,2').querySelectorAll('.pit')).toHaveLength(6);
    expect(cellAt(root, '4,1').querySelectorAll('.pit')).toHaveLength(0);
    const s = initialState(11, 'lilith');
    const pits = Object.values(s.map.cells).reduce((n, c) => n + (c.yield === 8 ? 6 : c.yield === 4 ? 3 : 0), 0);
    expect(draw(s).querySelectorAll('.pit')).toHaveLength(pits);
  });

  it('draws her ground in her hue, darker the deeper, with her sigil cut through it', () => {
    const root = draw(initialState(11, 'lilith'));
    const fill = (key: string) => [...root.querySelectorAll<SVGPolygonElement>('.ground.mass polygon:not(.seam)')].find((p) => p.parentElement!.getAttribute('transform') === cellAt(root, key).getAttribute('transform'))!.style.fill;
    const lum = (c: string) => (c.match(/\d+/g) ?? c.match(/[0-9a-f]{2}/gi)!.map((h) => String(parseInt(h, 16)))).slice(0, 3).reduce((n, v) => n + Number(v), 0);
    expect(lum(fill('2,0'))).toBeGreaterThan(lum(fill('10,0')));
    expect(root.querySelector('svg.map')!.getAttribute('style')).toContain('--shell: #b9a6d4');
    expect(root.querySelectorAll('.watermark path').length).toBeGreaterThan(0);
  });

  it('marks Lilith’s heart from the first frame', () => {
    const root = draw(initialState(11, 'lilith'));
    expect(root.querySelectorAll('.shell-heart')).toHaveLength(1);
    expect(cellAt(root, LILITH_HEART).querySelector('.shell-heart')).not.toBeNull();
  });

  it('shows the Inspector empty until a cell is clicked, then its side · depth · deposit line', async () => {
    const root = draw(withCells({ '2,1': { yield: 4 }, '1,0': { yield: 8 } }));
    expect(inspector(root)).toEqual([]);
    await click(cellAt(root, '2,1'));
    expect(inspector(root)).toEqual(['Deposit ×4 · Lilith’s · depth 3', 'Hold · 14\u2009038 / 14\u2009038 · recovers 28/s']);
    await click(cellAt(root, '1,0'));
    // 140 soldiers over the hive's three front cells: recovery 0.3 × (1 + 140/3/3) = 4.97/s; 1,0 pressed by three depth-2 cells, 3 × 0.0849/s.
    expect(inspector(root)).toEqual(['Deposit ×8 · the hive’s · depth 1', 'Workers · 4 · 0.96 honey/s', 'Hold · 100 · pressed 0.2/s · recovers 4.9/s']);
  });

  it('names no deposit on a ×1 cell, and names both hearts', async () => {
    const root = draw(withCells({ '3,2': { yield: 1 } }));
    await click(cellAt(root, '3,2'));
    expect(inspector(root)).toEqual(['Ground · Lilith’s · depth 5', 'Hold · 21\u2009077 / 21\u2009077 · recovers 42.1/s']);
    await click(cellAt(root, LILITH_HEART));
    // Along the ground, round the slit and out along the spine to the hook: 17 (12 straight).
    expect(inspector(root)?.[0]).toBe('Lilith’s heart · depth 17');
    await click(cellAt(root, '0,0'));
    // 400 bees: 260 workers, 16 posted, 244 waiting at the Heart.
    expect(inspector(root)).toEqual(['The Heart · depth 0', 'Workers · 4 · 0.12 honey/s · 244 waiting']);
  });

  it('shows a held cell’s posted workers and their honey, none on one with no post', async () => {
    // 20 bees: 13 workers. The ×4 cell 1,-1 takes 4 first, then 0,0, 0,1 and 1,0 by key: 4, 4, 1.
    const root = draw(withBrood(withCells({ '1,-1': { yield: 4 } }), 20));
    await click(cellAt(root, '1,-1'));
    expect(inspector(root)!.slice(0, 2)).toEqual(['Deposit ×4 · the hive’s · depth 1', 'Workers · 4 · 0.48 honey/s']);
    await click(cellAt(root, '1,0'));
    expect(inspector(root)!.slice(0, 2)).toEqual(['Ground · the hive’s · depth 1', 'Workers · 1 · 0.03 honey/s']);
    // Broods below the 400 a new game starts with: no play reaches them.
    const crowded = draw({ ...initialState(3, 'lilith'), hive: { ...initialState(0, 'lilith').hive, ...broodOf(5) } });
    await click(cellAt(crowded, '1,0'));
    expect(inspector(crowded)!.slice(0, 2)).toEqual(['Ground · the hive’s · depth 1', 'Workers · 0 · 0.00 honey/s']);
    // 100 bees: 65 workers, 16 posted, 49 waiting at the Heart.
    const full = draw({ ...initialState(3, 'lilith'), hive: { ...initialState(0, 'lilith').hive, ...broodOf(100) } });
    await click(cellAt(full, '0,0'));
    expect(inspector(full)).toEqual(['The Heart · depth 0', 'Workers · 4 · 0.12 honey/s · 49 waiting']);
  });

  it('has no tooltips', () => {
    const root = draw(initialState(11, 'lilith'));
    expect(root.querySelectorAll('title, [title]')).toHaveLength(0);
  });
});

describe('the ledger (spec 02, Ledger and Inspector)', () => {
  it('reads honey with its rate, then bees by caste', () => {
    // A brood below the 400 a new game starts with: no play reaches it.
    const s = { ...initialState(3, 'lilith'), honey: D(12_480.7), hive: { ...initialState(0, 'lilith').hive, ...broodOf(61.9) } };
    // 61 bees: 21 soldiers, 40 workers; four ×1 cells post 16 of them, 0.48 honey/s.
    expect(ledger(draw(s))).toEqual(['Honey · 12\u2009480 · +0.4/s', 'Bees · 61 · 40 workers · 21 soldiers', 'Holding']);
  });

  it('reads the front’s word third', () => {
    const s = { ...initialState(3, 'lilith'), hive: { ...initialState(0, 'lilith').hive, played: 700, gained: 650 } };
    expect(ledger(draw(s))[2]).toBe('Advancing');
    expect(ledger(draw({ ...s, hive: { ...s.hive, gained: null, lost: 650 } }))[2]).toBe('Pushed back');
  });

  it('reads the rate as the posted workers make it', () => {
    const s = { ...withCells({ '1,0': { yield: 8 }, '1,-1': { yield: 8 } }), hive: { ...initialState(0, 'lilith').hive, ...broodOf(61) } };
    // 2 × 4 × 8 + 8 × 1 = 72 yields: 2.16 honey/s.
    expect(ledger(draw(s))[0]).toBe('Honey · 0 · +2.1/s');
  });
});

/** Every cell within depth 5 the hive's, and 4,1 (depth 6, ×4) at hold 2 211, with 100 bees: ground no play reaches from a new game. */
function deepFront(): GameState {
  const s = initialState(3, 'lilith');
  const cells: Record<string, Partial<Cell>> = {};
  for (const key of Object.keys(s.map.cells)) if (depthOf(LILITH, key) <= 5) cells[key] = { side: 'hive', hold: D(100) };
  cells['4,1'] = { hold: D(2211.4), yield: 4 };
  return { ...withCells(cells), hive: { ...initialState(0, 'lilith').hive, ...broodOf(100) } };
}

/** The teeth biting into each wall of a cell: one count per edge it walls. */
const teeth = (root: HTMLElement, key: string) => [...cellAt(root, key).querySelectorAll('.contest > g')].map((g) => g.querySelectorAll('.tooth').length);
/** A cell's hold as its walls draw it, or null with none. */
const hold = (root: HTMLElement, key: string) => cellAt(root, key).querySelector('.contest')?.getAttribute('data-hold') ?? null;

describe('the contest (spec 02, Drawing it)', () => {
  it('walls every shell cell on the front along the edges it meets the hive, as long as its hold', () => {
    const root = draw(initialState(11, 'lilith'));
    // The front of a new game: five cells, all at full hold (the Heart has no ground to its west).
    expect(root.querySelectorAll('[data-cell].shell .contest')).toHaveLength(5);
    expect(hold(root, '2,0')).toBe('1');
    // 2,0 meets the hive only at 1,0: one wall, a whole edge long.
    expect(cellAt(root, '2,0').querySelectorAll('.wall')).toHaveLength(1);
    const wall = cellAt(root, '2,0').querySelector('.wall')!;
    const length = Math.hypot(Number(wall.getAttribute('x2')) - Number(wall.getAttribute('x1')), Number(wall.getAttribute('y2')) - Number(wall.getAttribute('y1')));
    expect(length).toBeCloseTo(8.4, 1);
    expect(hold(root, '3,-1')).toBeNull();
    const half = draw(withCells({ '2,0': { hold: D(5728.7) } }));
    expect(hold(half, '2,0')).toBe('0.5');
    const halfWall = cellAt(half, '2,0').querySelector('.wall')!;
    expect(Math.hypot(Number(halfWall.getAttribute('x2')) - Number(halfWall.getAttribute('x1')), Number(halfWall.getAttribute('y2')) - Number(halfWall.getAttribute('y1')))).toBeCloseTo(4.2, 1);
  });

  it('bites the struck cells’ walls with the hive’s teeth from the first frame, by strike ÷ recovery', () => {
    // 360 bees, 126 soldiers, could hold all five front cells; by key they strike 0,2 75.6/s,
    // 1,1 31.5/s and 2,-1 18.9/s, each recovering 22.9/s: ratios 3.3, 1.37 and 0.82.
    const root = draw(withBrood(initialState(11, 'lilith'), 360));
    for (const [key, n] of [['0,2', 3], ['1,1', 2], ['2,-1', 1], ['2,0', 0]] as const) {
      expect(teeth(root, key).length, key).toBeGreaterThan(0);
      for (const t of teeth(root, key)) expect(t, key).toBe(n);
      expect(cellAt(root, key).getAttribute('data-notches')).toBe(String(n));
    }
    // And each of the hive's three front cells, pressed at most 0.26/s against 4.5/s: walled, but none of her teeth, as she can't fell it (#319).
    for (const key of ['1,0', '0,1', '1,-1']) {
      expect(teeth(root, key).length, key).toBeGreaterThan(0);
      for (const t of teeth(root, key)) expect(t, key).toBe(0);
      expect(cellAt(root, key).getAttribute('data-notches')).toBe('0');
    }
  });

  it('bites the same strikes with fewer teeth under Adamant, the ground recovering ×1.5 (spec 06, Vows)', () => {
    // As above, each cell recovering 34.4/s: ratios 2.2, 0.92 and 0.55.
    const root = draw({ ...withBrood(initialState(11, 'lilith'), 360), vows: ['adamant'] });
    expect(cellAt(root, '0,2').getAttribute('data-notches')).toBe('2');
    expect(cellAt(root, '1,1').getAttribute('data-notches')).toBe('1');
    expect(cellAt(root, '2,-1').getAttribute('data-notches')).toBe('1');
    for (const t of teeth(root, '0,2')) expect(t).toBe(2);
  });

  it('walls every hive cell on the front toward the shell, bitten by her teeth only where her push back beats its recovery (#319)', () => {
    expect(draw(initialState(11, 'lilith')).querySelectorAll('[data-cell].held .contest')).toHaveLength(3);
    // No bees: recovery 0.3/s. 1,0 is pressed by 2,-1 and 1,1 (0.085/s each): 0.17/s, ratio 0.57: it holds, so no teeth.
    // 2,0 at 50 is pressed by those two and 3,-1 and 2,1 (depth 3, 0.089/s each): 0.35/s (ratio 1.16): two.
    const s = withBrood(withCells({ '2,0': { side: 'hive', hold: D(50) } }), 0);
    const root = draw(s);
    expect(hold(root, '2,0')).toBe('0.5');
    for (const [key, n] of [['1,0', 0], ['2,0', 2]] as const) {
      expect(teeth(root, key).length, key).toBeGreaterThan(0);
      for (const t of teeth(root, key)) expect(t, key).toBe(n);
    }
    // The Heart is not on the front: it draws no walls.
    expect(hold(root, '0,0')).toBeNull();
    // Three teeth need a harder press than any Lilith cell's since #308 (at most 0.7/s): Gamaliel's 14,0, deep along
    // her ground, is pressed about 1.17/s by her cells around it, ratio 3.9.
    const g = initialState(3, 'gamaliel');
    const deep = draw(withBrood({ ...g, map: { ...g.map, cells: { ...g.map.cells, '14,0': { ...g.map.cells['14,0']!, side: 'hive', hold: D(100) } } } }, 0));
    expect(teeth(deep, '14,0').length).toBeGreaterThan(0);
    for (const t of teeth(deep, '14,0')) expect(t).toBe(3);
  });

  it('shows Lilith fallen once her heart is taken', () => {
    expect(draw(initialState(11, 'lilith')).querySelector('.shell-heart.fallen')).toBeNull();
    expect(draw(withCells({ [LILITH_HEART]: { side: 'hive', hold: D(100) } })).querySelector('.shell-heart.fallen')).not.toBeNull();
  });
});

describe('a shell cell in the Inspector (spec 02, Ledger and Inspector)', () => {
  it('reads its hold and recovery, the strike on it with when it falls, and its push back', async () => {
    // 200 bees: 70 soldiers could hold all five front cells (pressed at most 0.35/s against
    // 0.3 × (1 + 70/4/3) = 2.05/s). 0,2, the nearest to falling, is struck 60%: 42/s. Full hold 11 457,
    // recovering 22.9/s: falls on strike ⌈(100 − 22.9) ÷ (42 − 22.9)⌉ = 5. Depth 2 presses 0.077 × 1.05² = 0.085/s.
    const root = draw(withBrood(withCells({ '0,2': { hold: D(100), yield: 1 } }), 200));
    await click(cellAt(root, '0,2'));
    expect(inspector(root)).toEqual(['Ground · Lilith’s · depth 2', 'Hold · 100 / 11\u2009457 · recovers 22.9/s', 'Strike · 42/s · falls in 0:05', 'Push back · 0.08/s on the hive beside it']);
    // #323: a heading, then label/value rows that fill two lines and flow into the next column of label and value.
    const rows = [...root.querySelectorAll<HTMLElement>('.inspector .inspector-rows .row')];
    expect(rows.map((r) => [r.querySelector('dt')?.textContent, r.style.getPropertyValue('--at'), r.style.getPropertyValue('--line')])).toEqual([
      ['Hold', '1', '1'],
      ['Strike', '1', '2'],
      ['Push back', '3', '1'],
    ]);
  });

  it('says when the strike won’t fell it, and why a cell it could not hold isn’t struck', async () => {
    // 5 bees: 1 soldier strikes only ground it could hold: 0,2 and 2,-2, beside the gaps, pressed
    // 0.26/s against 0.3 × (1 + 1/4/3) = 0.325/s recovery; the other three would be pressed 0.35/s.
    // 2,-2 is struck 25%, 0.25/s, against 22.9/s recovery.
    const root = draw(withBrood(initialState(3, 'lilith'), 5));
    await click(cellAt(root, '2,-2'));
    expect(inspector(root)!.slice(1, 3)).toEqual(['Hold · 11\u2009457 / 11\u2009457 · recovers 22.9/s', 'Strike · 0.2/s · won’t fall']);
    // 2,0, taken, would be pressed 0.35/s against 0.325/s.
    await click(cellAt(root, '2,0'));
    expect(inspector(root)!.slice(1)).toEqual(['Hold · 11\u2009457 / 11\u2009457 · recovers 22.9/s', 'Strike · none · would fall back (pressed 0.3/s, recovers 0.3/s)', 'Push back · 0.08/s on the hive beside it']);
    // Deep in the shell: no strike, no push back on the hive.
    await click(cellAt(root, '5,0'));
    expect(inspector(root)).toHaveLength(2);
  });

  it('says why a deep front cell isn’t struck', async () => {
    // No bees: recovery 0.3/s. 4,1 taken would be pressed by 5,0 5,1 (depth 7, 0.108/s) and 4,2 (depth 6, 0.103/s): 0.32/s;
    // the slit's gaps beside it press nothing.
    const root = draw({ ...deepFront(), hive: { ...initialState(0, 'lilith').hive, ...broodOf(0) } });
    await click(cellAt(root, '4,1'));
    expect(inspector(root)).toEqual([
      'Deposit ×4 · Lilith’s · depth 6',
      'Hold · 2\u2009211 / 25\u2009825 · recovers 51.6/s',
      'Strike · none · would fall back (pressed 0.3/s, recovers 0.3/s)',
      'Push back · 0.1/s on the hive beside it',
    ]);
  });

  it('shows at most five lines for any cell', async () => {
    const root = draw(deepFront());
    for (const key of ['0,0', '1,0', '4,1', '5,0', LILITH_HEART]) {
      await click(cellAt(root, key));
      expect(inspector(root)!.length).toBeLessThanOrEqual(5);
    }
  });
});
