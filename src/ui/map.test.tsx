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

/** `state` with a brood of `bees` and no builders kept: a brood no play reaches on that ground. */
const withBrood = (state: GameState, bees: number): GameState => ({ ...state, hive: { ...state.hive, ...broodOf(bees) } });

/** `state` with the soldiers' cap off, through the tick box's order: every soldier the share makes strikes. */
const uncapped = (state: GameState): GameState => acted(state, { type: 'setCapped', capped: false, at: 0 });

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
    // A new game's 2 builders build up 0,1, the first by key of the cells on the way to the front at depth 1: none on 1,0.
    // Warmth 1 at the Heart × 0.7 across a level-0 cell. 12 bees: 2 builders, round(40% × 10) = 4 soldiers, 6 workers;
    // the ×8 cell ranks first and takes its room of 4, making 4 × 0.1 × 8 = 3.2 honey/s. No hold row: the hive's ground isn't pushed back.
    expect(inspector(root)).toEqual(['Deposit ×8 · the hive’s · depth 1', 'Level · 0 · 0 / 150', 'Warmth · 0.70', 'Workers · 4 of 4 · 3.20 honey/s']);
  });

  it('names no deposit on a ×1 cell, and names both hearts', async () => {
    const root = draw(withCells({ '3,2': { yield: 1 } }));
    await click(cellAt(root, '3,2'));
    expect(inspector(root)).toEqual(['Ground · Lilith’s · depth 5', 'Hold · 21\u2009077 / 21\u2009077 · recovers 42.1/s']);
    await click(cellAt(root, LILITH_HEART));
    // Along the ground, round the slit and out along the spine to the hook: 17 (12 straight).
    expect(inspector(root)?.[0]).toBe('Lilith’s heart · depth 17');
    await click(cellAt(root, '0,0'));
    // The Heart has no level and warmth 1. Of a new game's 6 workers it takes its room of 4 first, the nearest: 4 × 0.1 = 0.4 honey/s. It hatches 1 bee in 300 s (#343).
    expect(inspector(root)).toEqual(['The Heart · depth 0', 'Warmth · 1.00', 'Workers · 4 of 4 · 0.40 honey/s', 'Hatching · 12/h']);
  });

  it('shows a held cell’s posted workers and their honey, none on one with no post', async () => {
    /** The cell's heading and its workers row. */
    const workers = (root: HTMLElement) => [inspector(root)![0], inspector(root)!.find((l) => l.startsWith('Workers'))];
    // 20 bees, none kept: round(40% × 20) = 8 soldiers, 12 workers. The ×4 cell 1,-1 takes 4 first (4 × 0.1 × 4 = 1.6 honey/s),
    // then the Heart, the nearest, then 0,1 by key: 4, 4, and none left for 1,0.
    const root = draw(withBrood(withCells({ '1,-1': { yield: 4 } }), 20));
    await click(cellAt(root, '1,-1'));
    expect(workers(root)).toEqual(['Deposit ×4 · the hive’s · depth 1', 'Workers · 4 of 4 · 1.60 honey/s']);
    await click(cellAt(root, '1,0'));
    expect(workers(root)).toEqual(['Ground · the hive’s · depth 1', 'Workers · 0 of 4 · 0.00 honey/s']);
    // Broods with no builders kept: no play reaches them. 5 bees: 2 soldiers, 3 workers, all at the Heart.
    const crowded = draw({ ...initialState(3, 'lilith'), hive: { ...initialState(0, 'lilith').hive, ...broodOf(5) } });
    await click(cellAt(crowded, '1,0'));
    expect(workers(crowded)).toEqual(['Ground · the hive’s · depth 1', 'Workers · 0 of 4 · 0.00 honey/s']);
    // 100 bees: round(40% × 100) = 40 soldiers, capped at what the front can use, 4 × 7 edges + 10 = 38; 62 workers,
    // 16 posted on the four held cells, 46 waiting at the Heart.
    const full = draw({ ...initialState(3, 'lilith'), hive: { ...initialState(0, 'lilith').hive, ...broodOf(100) } });
    await click(cellAt(full, '0,0'));
    expect(inspector(full)).toEqual(['The Heart · depth 0', 'Warmth · 1.00', 'Workers · 4 of 4 · 0.40 honey/s · 46 waiting', 'Hatching · 12/h']);
  });

  it('has no tooltips', () => {
    const root = draw(initialState(11, 'lilith'));
    expect(root.querySelectorAll('title, [title]')).toHaveLength(0);
  });
});

describe('the ledger (spec 02, Ledger and Inspector)', () => {
  it('reads honey with its rate, then bees by caste', () => {
    // A brood with no builders kept: no play reaches it.
    const s = { ...initialState(3, 'lilith'), honey: D(12_480.7), hive: { ...initialState(0, 'lilith').hive, ...broodOf(61.9) } };
    // 61 bees: round(40% × 61) = 24 soldiers, 37 workers; four ×1 cells post 16 of them, 16 × 0.1 = 1.6 honey/s.
    expect(ledger(draw(s))).toEqual(['Honey · 12\u2009480 · +1.6/s', 'Bees · 61 · 37 workers · 0 builders · 24 soldiers', 'Holding']);
  });

  it('reads the front’s word third', () => {
    const s = { ...initialState(3, 'lilith'), hive: { ...initialState(0, 'lilith').hive, played: 700, gained: 650 } };
    expect(ledger(draw(s))[2]).toBe('Advancing');
    expect(ledger(draw({ ...s, hive: { ...s.hive, gained: null, lost: 650 } }))[2]).toBe('Pushed back');
  });

  it('reads the rate as the posted workers make it', () => {
    const s = { ...withCells({ '1,0': { yield: 8 }, '1,-1': { yield: 8 } }), hive: { ...initialState(0, 'lilith').hive, ...broodOf(61) } };
    // 37 workers fill the room of 16: 2 × 4 × 8 + 8 × 1 = 72 yields × 0.1 = 7.2 honey/s, on the 160 a new game starts with.
    expect(ledger(draw(s))[0]).toBe('Honey · 160 · +7.2/s');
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
    // 360 bees, the cap off: round(40% × 360) = 144 soldiers; by key they strike 0,2 86.4/s, 1,1 36/s and 2,-1 21.6/s,
    // each recovering 0.002 × 11 457 = 22.9/s: ratios 3.77, 1.57 and 0.94. 2,0, the fourth, isn't struck.
    const root = draw(uncapped(withBrood(initialState(11, 'lilith'), 360)));
    for (const [key, n] of [['0,2', 3], ['1,1', 2], ['2,-1', 1], ['2,0', 0]] as const) {
      expect(teeth(root, key).length, key).toBeGreaterThan(0);
      for (const t of teeth(root, key)) expect(t, key).toBe(n);
      expect(cellAt(root, key).getAttribute('data-notches')).toBe(String(n));
    }
    // And each of the hive's three front cells: walled, but none of her teeth, as nothing pushes it back (#340).
    for (const key of ['1,0', '0,1', '1,-1']) {
      expect(teeth(root, key).length, key).toBeGreaterThan(0);
      for (const t of teeth(root, key)) expect(t, key).toBe(0);
      expect(cellAt(root, key).getAttribute('data-notches')).toBe('0');
    }
  });

  it('bites the same strikes with fewer teeth under Adamant, the ground recovering ×1.5 (spec 06, Vows)', () => {
    // As above, each cell recovering 22.9 × 1.5 = 34.4/s: ratios 2.51, 1.05 and 0.63.
    const root = draw({ ...uncapped(withBrood(initialState(11, 'lilith'), 360)), vows: ['adamant'] });
    expect(cellAt(root, '0,2').getAttribute('data-notches')).toBe('2');
    expect(cellAt(root, '1,1').getAttribute('data-notches')).toBe('2');
    expect(cellAt(root, '2,-1').getAttribute('data-notches')).toBe('1');
    for (const t of teeth(root, '0,2')) expect(t).toBe(2);
  });

  it('walls every hive cell on the front toward the shell at full, and draws none of her teeth on it (#340)', () => {
    expect(draw(initialState(11, 'lilith')).querySelectorAll('[data-cell].held .contest')).toHaveLength(3);
    // The hive's ground isn't pushed back: 2,0, held at a hold of 50, is walled at full like 1,0, with no teeth.
    const s = withBrood(withCells({ '2,0': { side: 'hive', hold: D(50) } }), 0);
    const root = draw(s);
    for (const key of ['1,0', '2,0', '0,1', '1,-1']) {
      expect(hold(root, key), key).toBe('1');
      expect(teeth(root, key).length, key).toBeGreaterThan(0);
      for (const t of teeth(root, key)) expect(t, key).toBe(0);
      expect(cellAt(root, key).getAttribute('data-notches'), key).toBe('0');
    }
    // The Heart is not on the front: it draws no walls.
    expect(hold(root, '0,0')).toBeNull();
    // Deep in her ground too: Gamaliel's 14,0, held and ringed by her cells, draws no teeth.
    const g = initialState(3, 'gamaliel');
    const deep = draw(withBrood({ ...g, map: { ...g.map, cells: { ...g.map.cells, '14,0': { ...g.map.cells['14,0']!, side: 'hive', hold: D(100) } } } }, 0));
    expect(teeth(deep, '14,0').length).toBeGreaterThan(0);
    for (const t of teeth(deep, '14,0')) expect(t).toBe(0);
  });

  it('shows Lilith fallen once her heart is taken', () => {
    expect(draw(initialState(11, 'lilith')).querySelector('.shell-heart.fallen')).toBeNull();
    expect(draw(withCells({ [LILITH_HEART]: { side: 'hive', hold: D(100) } })).querySelector('.shell-heart.fallen')).not.toBeNull();
  });
});

describe('levels and warmth on the map (spec 02, The tended hive, Seen on the map)', () => {
  it('writes each held cell’s level and warmth on it but the Heart’s, and nothing on her cells', () => {
    // 0,1 built up to level 1 by hand: warmth 1 × 0.85 there, 1 × 0.7 on the level-0 cells 1,0 and 1,-1.
    const s = { ...initialState(11, 'lilith'), levels: { '0,1': { level: 1, work: 0 } } };
    const root = draw(s);
    const marked = (key: string) => [cellAt(root, key).getAttribute('data-level'), cellAt(root, key).getAttribute('data-warmth'), cellAt(root, key).querySelector('.cell-level')?.textContent ?? null];
    expect(marked('0,1')).toEqual(['1', '0.85', '1 · 0.85']);
    expect(marked('1,0')).toEqual(['0', '0.70', '0 · 0.70']);
    expect(marked('1,-1')).toEqual(['0', '0.70', '0 · 0.70']);
    expect(marked('0,0')).toEqual([null, null, null]);
    expect(marked('2,0')).toEqual([null, null, null]);
    expect(root.querySelectorAll('[data-level]')).toHaveLength(3);
  });
});

describe('a shell cell in the Inspector (spec 02, Ledger and Inspector)', () => {
  it('reads its hold and recovery, and the strike on it with when it falls', async () => {
    // 200 bees, the cap off: round(40% × 200) = 80 soldiers. 0,2, the first struck, takes 60%: 48/s. Full hold 11 457,
    // recovering 22.9/s: falls on strike ⌈(100 − 22.9) ÷ (48 − 22.9)⌉ = ⌈3.07⌉ = 4. No push back row: the hive's ground isn't pushed back.
    const root = draw(uncapped(withBrood(withCells({ '0,2': { hold: D(100), yield: 1 } }), 200)));
    await click(cellAt(root, '0,2'));
    expect(inspector(root)).toEqual(['Ground · Lilith’s · depth 2', 'Hold · 100 / 11\u2009457 · recovers 22.9/s', 'Strike · 48/s · falls in 0:04']);
    // #323: a heading, then label/value rows that fill two lines and flow into the next column of label and value.
    const rows = [...root.querySelectorAll<HTMLElement>('.inspector .inspector-rows .row')];
    expect(rows.map((r) => [r.querySelector('dt')?.textContent, r.style.getPropertyValue('--at'), r.style.getPropertyValue('--line')])).toEqual([
      ['Hold', '1', '1'],
      ['Strike', '1', '2'],
    ]);
  });

  it('says when the strike won’t fell it, and gives a front cell it doesn’t strike no strike row', async () => {
    // 5 bees: round(40% × 5) = 2 soldiers, striking the first three front cells by key: 2,-1, the third, takes 15%, 0.3/s,
    // against 22.9/s recovery. 2,0 and 2,-2 aren't among the three.
    const root = draw(withBrood(initialState(3, 'lilith'), 5));
    await click(cellAt(root, '2,-1'));
    expect(inspector(root)!.slice(1)).toEqual(['Hold · 11\u2009457 / 11\u2009457 · recovers 22.9/s', 'Strike · 0.3/s · won’t fall']);
    await click(cellAt(root, '2,0'));
    expect(inspector(root)!.slice(1)).toEqual(['Hold · 11\u2009457 / 11\u2009457 · recovers 22.9/s']);
    // Deep in the shell: no strike.
    await click(cellAt(root, '5,0'));
    expect(inspector(root)).toHaveLength(2);
  });

  it('shows at most five lines for any cell', async () => {
    const root = draw(deepFront());
    for (const key of ['0,0', '1,0', '4,1', '5,0', LILITH_HEART]) {
      await click(cellAt(root, key));
      expect(inspector(root)!.length).toBeLessThanOrEqual(5);
    }
  });
});
