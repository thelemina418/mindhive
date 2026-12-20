// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { rowReads } from './mark-rows.test-helper';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { depthOf, initialState, type Cell, type GameState } from '../engine/engine';
import { D } from '../engine/num';
import { acted } from '../engine/cadence.test-helper';
import { broodOf, LILITH, LILITH_HEART } from '../engine/ground.test-helper';
import { inspectorText } from './inspector.test-helper';
import { luminance } from './colour.test-helper';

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

/** `state` with soldiers past what the front can use, through the tick box's order: every soldier the share makes strikes. */
const pastUse = (state: GameState): GameState => acted(state, { type: 'setOnlyUsable', onlyUsable: false, at: 0 });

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

  it('marks a deposit with drops at the head of its cell, two for ×4 and three for ×8, and plain ground with none', () => {
    const root = draw(withCells({ '2,1': { yield: 4 }, '2,2': { yield: 8 }, '4,1': { yield: 1 } }));
    expect(cellAt(root, '2,1').querySelectorAll('.drop')).toHaveLength(2);
    expect(cellAt(root, '2,2').querySelectorAll('.drop')).toHaveLength(3);
    expect(cellAt(root, '4,1').querySelectorAll('.drop')).toHaveLength(0);
    const s = initialState(11, 'lilith');
    const drops = Object.values(s.map.cells).reduce((n, c) => n + (c.yield === 8 ? 3 : c.yield === 4 ? 2 : 0), 0);
    expect(draw(s).querySelectorAll('.drop')).toHaveLength(drops);
  });

  it('draws her ground in her hue, darker the deeper, flat: nothing is drawn through it', () => {
    const root = draw(initialState(11, 'lilith'));
    const fill = (key: string) => [...root.querySelectorAll<SVGPolygonElement>('.ground.mass polygon:not(.seam)')].find((p) => p.parentElement!.parentElement!.getAttribute('transform') === cellAt(root, key).getAttribute('transform'))!.style.fill;
    // Each fill holds her colour on the light sheet and on the dark one (`light-dark(…)`): darker the deeper on both.
    const drawn = (key: string) => fill(key).match(/#[0-9a-f]{6}/gi)!;
    expect(drawn('2,0')).toHaveLength(2);
    for (const sheet of [0, 1]) expect(luminance(drawn('2,0')[sheet]!)).toBeGreaterThan(luminance(drawn('10,0')[sheet]!));
    expect(root.querySelector('svg.map')!.getAttribute('style')).toContain('--shell: #a74696');
    expect(root.querySelector('.watermark')).toBeNull();
    // Her sigil stands in her heart alone.
    expect(root.querySelectorAll('.sigil')).toHaveLength(1);
  });

  it('marks Lilith’s heart from the first frame', () => {
    const root = draw(initialState(11, 'lilith'));
    expect(root.querySelectorAll('.shell-heart')).toHaveLength(1);
    expect(cellAt(root, LILITH_HEART).querySelector('.shell-heart')).not.toBeNull();
  });

  it('shows the Inspector empty until a cell is clicked, then its card: what it is, whose and its depth, its lead and its facts', async () => {
    const root = draw(withCells({ '2,1': { yield: 4 }, '1,0': { yield: 8 } }));
    expect(inspector(root)).toEqual([]);
    await click(cellAt(root, '2,1'));
    expect(inspector(root)).toEqual(['Deposit ×4 · Lilith’s · depth 3', 'Hold · 1\u2009174 / 1\u2009174', 'recovers · 2.9/s']);
    await click(cellAt(root, '1,0'));
    // A new game's 2 builders build up 0,1, the first by key of the cells on the way to the front at depth 1: none on 1,0.
    // Warmth 1 at the Heart × 0.7 across a level-0 cell. 12 bees: 2 builders, round(40% × 10) = 4 soldiers, 6 workers;
    // the ×8 cell ranks first and takes its room of 4, making 4 × 0.1 × 8 = 3.2 honey/s. No hold row: the hive's ground isn't pushed back.
    // On her front it holds its 3 starting walls of 100, which stand her first husk's 100 (#348). Its second line is its comb (#442).
    expect(inspector(root)).toEqual(['Deposit ×8 · level 0 · the hive’s · depth 1 · on the front', 'To level 1 · 0 / 150', 'Warmth · 0.70', 'Workers · 4/4', 'Honey · 3.20/s', 'Walls · 3/3', 'Comb · level 0 · honey ×1 · next: 5 workers']);
  });

  it('names no deposit on a ×1 cell, and names both hearts', async () => {
    const root = draw(withCells({ '3,2': { yield: 1 } }));
    await click(cellAt(root, '3,2'));
    expect(inspector(root)).toEqual(['Cell · Lilith’s · depth 5', 'Hold · 1\u2009306 / 1\u2009306', 'recovers · 3.2/s']);
    await click(cellAt(root, LILITH_HEART));
    // Along the ground, round the slit and out along the spine to the hook: 17 (12 straight).
    expect(inspector(root)?.[0]).toBe('Lilith’s heart · depth 17');
    await click(cellAt(root, '0,0'));
    // The Heart has no level, and its warmth, full, is unsaid. Of a new game's 6 workers it takes its room of 4 first, the nearest: 4 × 0.1 = 0.4 honey/s. It hatches 1 bee in 300 s (#343).
    expect(inspector(root)).toEqual(['Heart · the hive’s · depth 0', 'Hatching · 12/h', 'Workers · 4/4', 'Honey · 0.40/s']);
  });

  it('shows a held cell’s posted workers and their honey, none on one with no post', async () => {
    /** What the cell is, and its workers and their honey. */
    const workers = (root: HTMLElement) => [inspector(root)![0]!.split(' · ')[0], ...inspector(root)!.filter((l) => /^(Workers|Honey) /.test(l))];
    // 20 bees, none kept: round(40% × 20) = 8 soldiers, 12 workers. The ×4 cell 1,-1 takes 4 first (4 × 0.1 × 4 = 1.6 honey/s),
    // then the Heart, the nearest, then 0,1 by key: 4, 4, and none left for 1,0.
    const root = draw(withBrood(withCells({ '1,-1': { yield: 4 } }), 20));
    await click(cellAt(root, '1,-1'));
    expect(workers(root)).toEqual(['Deposit ×4', 'Workers · 4/4', 'Honey · 1.60/s']);
    await click(cellAt(root, '1,0'));
    expect(workers(root)).toEqual(['Cell', 'Workers · 0/4', 'Honey · 0.00/s']);
    // Broods with no builders kept: no play reaches them. 5 bees: 2 soldiers, 3 workers, all at the Heart.
    const crowded = draw({ ...initialState(3, 'lilith'), hive: { ...initialState(0, 'lilith').hive, ...broodOf(5) } });
    await click(cellAt(crowded, '1,0'));
    expect(workers(crowded)).toEqual(['Cell', 'Workers · 0/4', 'Honey · 0.00/s']);
    // 100 bees: round(40% × 100) = 40 soldiers, kept to what the front can use, 4 × 7 edges + 10 = 38; 62 workers,
    // 16 posted on the four held cells, 46 waiting at the Heart.
    const full = draw({ ...initialState(3, 'lilith'), hive: { ...initialState(0, 'lilith').hive, ...broodOf(100) } });
    await click(cellAt(full, '0,0'));
    expect(inspector(full)).toEqual(['Heart · the hive’s · depth 0', 'Hatching · 12/h', 'Workers · 4/4', 'Honey · 0.40/s', 'Waiting · 46']);
  });

  it('has no tooltips', () => {
    const root = draw(initialState(11, 'lilith'));
    expect(root.querySelectorAll('title, [title]')).toHaveLength(0);
  });
});

describe('the ledger (spec 02, Ledger and Inspector)', () => {
  it('reads honey with its rate, then the bee count: the castes are the Bees group’s rows (#368)', () => {
    // A brood with no builders kept: no play reaches it.
    const s = { ...initialState(3, 'lilith'), honey: D(12_480.7), hive: { ...initialState(0, 'lilith').hive, ...broodOf(61.9) } };
    // 61 bees: round(40% × 61) = 24 soldiers, 37 workers; four ×1 cells post 16 of them, 16 × 0.1 = 1.6 honey/s.
    const root = draw(s);
    expect(ledger(root)).toEqual(['Honey · 12\u2009480 · +1.6/s', 'Bees · 61 · +0.2/min']);
    expect(rowReads(root.querySelector('[aria-label="Bees"]')).map((o) => o?.split(' · ').slice(0, 3).join(' · '))).toEqual(['Soldiers · 40% · 24', 'Workers · 37 · room 16', 'Builders · 0 · room 4']);
  });

  it('reads the front’s word beside the Front group’s caption (#368)', () => {
    const s = { ...initialState(3, 'lilith'), hive: { ...initialState(0, 'lilith').hive, played: 700, gained: 650 } };
    const word = (root: HTMLElement) => root.querySelector('[aria-label="Front"] .section-head [data-slot="front"]')?.textContent;
    expect(word(draw(s))).toBe('Advancing');
    expect(word(draw({ ...s, hive: { ...s.hive, gained: null, lost: 650 } }))).toBe('Pushed back');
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

/** A cell's traces (a struck cell's two, or the hold's alone), or null with none. */
const traces = (root: HTMLElement, key: string) => cellAt(root, key).querySelector('.traces');
/** The number written in a cell, or null with none. */
const written = (root: HTMLElement, key: string) => cellAt(root, key).querySelector('text')?.textContent ?? null;

describe('the contest (DESIGN.md, the map)', () => {
  it('draws a struck cell’s two traces along the hexagon: the hold left outside, the strike inside with a tick where her recovery stands', () => {
    // Propylaia, 400 bees, soldiers past what the front can use: 160 soldiers fill every edge of her front, 4 at warmth 0.7 an edge, and 132
    // harry 1,1, which recovers half its 2.5. 1,1: 5.6 against 1.25; 2,-1: 5.6 against 2.5; 0,2: 2.8 against 2.5.
    const root = draw(pastUse(withBrood(initialState(11), 400)));
    for (const [key, recovery] of [['1,1', 1.25 / 5.6], ['2,-1', 2.5 / 5.6], ['0,2', 2.5 / 2.8]] as const) {
      const t = traces(root, key)!;
      expect(t.querySelectorAll('.trace'), key).toHaveLength(2);
      expect(t.querySelector('.trace.hold'), key).not.toBeNull();
      expect(t.querySelector('.trace.strike'), key).not.toBeNull();
      expect(t.querySelectorAll('.recovery'), key).toHaveLength(1);
      // Every edge is full, so the strike's trace runs the whole hexagon, and the tick stands at her recovery's share of it.
      expect(t.getAttribute('data-strike'), key).toBe('1');
      expect(Number(t.getAttribute('data-recovery')), key).toBeCloseTo(recovery, 3);
      expect(t.getAttribute('data-hold'), key).toBe('1');
      expect(cellAt(root, key).getAttribute('data-struck')).toBe('true');
    }
    // The teeth and the walls as long as a cell's hold are gone.
    expect(root.querySelector('.tooth, .contest')).toBeNull();
  });

  it('writes the time left in a cell that is falling, and nothing in one that is not struck', () => {
    const root = draw(pastUse(withBrood(initialState(11), 400)));
    // 1,1: (1 000 − 1.25) ÷ (5.6 − 1.25) = 229.6 s; 2,-1: 997.5 ÷ 3.1 = 321.8 s.
    expect(written(root, '1,1')).toBe('3:50');
    expect(written(root, '2,-1')).toBe('5:22');
    expect(written(root, '0,2')).toMatch(/^\d+:\d\d$/);
    // With 25 bees (10 soldiers) only 1,1 is struck: 2,0, at its full hold, draws no trace and no number.
    const few = draw(withBrood(initialState(11), 25));
    expect(traces(few, '1,1')).not.toBeNull();
    expect(written(few, '1,1')).toMatch(/^\d+:\d\d$/);
    expect(traces(few, '2,0')).toBeNull();
    expect(written(few, '2,0')).toBeNull();
    expect(cellAt(few, '2,0').hasAttribute('data-struck')).toBe(false);
  });

  it('draws the hold’s trace alone on a cell short of its hold that nothing strikes, as long as the hold left', () => {
    const half = draw(withBrood(withCells({ '2,0': { hold: D(556.5) } }), 0));
    const t = traces(half, '2,0')!;
    expect(t.getAttribute('data-hold')).toBe('0.5');
    expect(t.querySelectorAll('.trace')).toHaveLength(1);
    expect(t.querySelector('.trace.hold')!.getAttribute('style')).toContain('50.00 100');
    expect(t.querySelector('.recovery')).toBeNull();
    expect(written(half, '2,0')).toBeNull();
    // Deep in her ground, at full hold: nothing.
    expect(traces(half, '3,-1')).toBeNull();
  });

  it('passes over a cell the soldiers cannot beat under Adamant, the ground recovering ×1.5 (spec 06, Vows)', () => {
    // As above, each cell recovering 2.5 × 1.5 = 3.75/s: 1,1 5.6 against 1.875, 2,-1 5.6 against 3.75; 0,2's 2.8
    // no longer beats 3.75, and it is passed over: no trace, no time.
    const root = draw({ ...pastUse(withBrood(initialState(11), 400)), vows: { adamant: 1 } });
    expect(Number(traces(root, '1,1')!.getAttribute('data-recovery'))).toBeCloseTo(1.875 / 5.6, 3);
    expect(Number(traces(root, '2,-1')!.getAttribute('data-recovery'))).toBeCloseTo(3.75 / 5.6, 3);
    expect(traces(root, '0,2')).toBeNull();
    expect(written(root, '0,2')).toBeNull();
  });

  it('draws no trace on the hive’s ground, which nothing strikes across an edge (#340): her husks strike its walls of wax', () => {
    const lilith = draw(pastUse(withBrood(initialState(11, 'lilith'), 360)));
    expect(lilith.querySelectorAll('[data-cell].held .traces')).toHaveLength(0);
    // Each of the hive's three cells of the front: three full walls inked on its sides, counted from the top.
    for (const key of ['1,0', '0,1', '1,-1']) {
      const walls = cellAt(lilith, key).querySelector('.walls')!;
      expect([walls.getAttribute('data-full'), walls.getAttribute('data-holds')], key).toEqual(['3', '3']);
      // One path inks all three, round the corners, so they meet rather than stop short of each other (#400).
      expect(walls.querySelectorAll('.wall'), key).toHaveLength(1);
      expect(walls.querySelector('.wall')!.getAttribute('data-walls'), key).toBe('3');
      expect(walls.querySelector('.wall')!.getAttribute('d')!.match(/[MLZ]/g), key).toEqual(['M', 'L', 'L', 'L']);
      expect(cellAt(lilith, key).querySelector('.bite'), key).toBeNull();
    }
    // The Heart is never struck: no walls. Propylaia sends no husks: none anywhere.
    expect(cellAt(lilith, '0,0').querySelector('.walls')).toBeNull();
    expect(draw(initialState(11)).querySelector('.walls')).toBeNull();
  });

  it('inks a scaffold thin with its wax along it, dots a wall the cell could hold, and cuts her bite into a cell that would not stand the next husk', () => {
    // By hand: 1,0 with one full wall and a second scaffolded, 55 of its 100 wax laid; 0,1 with 60 wax, short of the 100 a husk takes.
    const s = initialState(11, 'lilith');
    const root = draw({ ...s, walls: { ...s.walls, '1,0': { wax: 155, scaffolds: 2 }, '0,1': { wax: 60, scaffolds: 1 } } });
    const walls = cellAt(root, '1,0').querySelector('.walls')!;
    // The wall and the wax laid along the scaffold after it are one path: the wall's side, then on round the corner.
    expect(walls.querySelector('.wall')!.getAttribute('data-walls')).toBe('1');
    expect(walls.querySelector('.wall')!.getAttribute('d')!.match(/[MLZ]/g)).toEqual(['M', 'L', 'L']);
    expect(walls.querySelectorAll('.scaffold .frame')).toHaveLength(1);
    expect(walls.querySelector('.scaffold')!.getAttribute('data-laid')).toBe('0.55');
    expect(walls.getAttribute('data-filling')).toBe('0.55');
    expect(walls.querySelectorAll('.room')).toHaveLength(1);
    expect(cellAt(root, '1,0').querySelector('.bite')).toBeNull();
    // The bite is cut into a side facing her: 0,1's east, where 1,1 is hers.
    expect(cellAt(root, '0,1').querySelector('.bite')!.getAttribute('data-bite')).toBe('0');
  });

  it('inks every side of a cell with six walls, on Lilith with three chandlery levels', () => {
    const s = initialState(11, 'lilith');
    const root = draw({ ...s, buildings: { '1,-1': 'chandlery' }, buildingLevels: { '1,-1': { level: 3, work: 0 } }, walls: { ...s.walls, '1,0': { wax: 600, scaffolds: 6 } } });
    const walls = cellAt(root, '1,0').querySelector('.walls')!;
    expect([walls.getAttribute('data-full'), walls.getAttribute('data-holds')]).toEqual(['6', '6']);
    // One path round every side, closed, so the last wall meets the first at the top corner.
    expect(walls.querySelector('.wall')!.getAttribute('data-walls')).toBe('6');
    expect(walls.querySelector('.wall')!.getAttribute('d')!.match(/[MLZ]/g)).toEqual(['M', 'L', 'L', 'L', 'L', 'L', 'Z']);
    // 0,1 still holds three of the six it could: three inked, three dotted.
    const three = cellAt(root, '0,1').querySelector('.walls')!;
    expect([three.querySelector('.wall')!.getAttribute('data-walls'), three.querySelectorAll('.room').length]).toEqual(['3', 3]);
    // The chandlery's level is three bars under its mark.
    expect(cellAt(root, '1,-1').querySelectorAll('[data-building="chandlery"] [data-bars="3"] line')).toHaveLength(3);
  });

  it('shows Lilith fallen once her heart is taken', () => {
    expect(draw(initialState(11, 'lilith')).querySelector('.shell-heart.fallen')).toBeNull();
    expect(draw(withCells({ [LILITH_HEART]: { side: 'hive', hold: D(100) } })).querySelector('.shell-heart.fallen')).not.toBeNull();
  });
});

describe('levels and warmth on the map (DESIGN.md, the map)', () => {
  it('marks each held cell’s level in pips at its foot, and writes its warmth on the hive’s cells of the front but the Heart', () => {
    // 0,1 built up to level 1 by hand: warmth 1 × 0.85 there, 1 × 0.7 on the level-0 cells 1,0 and 1,-1.
    const s = { ...initialState(11, 'lilith'), levels: { '0,1': { level: 1, work: 0 } } };
    const root = draw(s);
    const marked = (key: string) => [cellAt(root, key).getAttribute('data-level'), cellAt(root, key).getAttribute('data-warmth'), cellAt(root, key).querySelectorAll('.pip').length, cellAt(root, key).querySelector('.number.warmth')?.textContent ?? null];
    expect(marked('0,1')).toEqual(['1', '0.85', 1, '0.85']);
    expect(marked('1,0')).toEqual(['0', '0.70', 0, '0.70']);
    expect(marked('1,-1')).toEqual(['0', '0.70', 0, '0.70']);
    expect(marked('0,0')).toEqual([null, null, 0, null]);
    expect(marked('2,0')).toEqual([null, null, 0, null]);
    expect(root.querySelectorAll('[data-level]')).toHaveLength(3);
    // The level is never written.
    expect(root.querySelector('.cell-level')).toBeNull();
  });

  it('writes no warmth on a held cell off the front, and draws the hive’s honey paler as warmth falls', () => {
    // 1,0, 2,0 and every cell beside 1,0 held by hand: 1,0 is ringed by held ground, off the front.
    const s = withBrood(withCells({ '2,0': { side: 'hive', hold: D(100) }, '2,-1': { side: 'hive', hold: D(100) }, '1,1': { side: 'hive', hold: D(100) } }), 0);
    const root = draw({ ...s, levels: { '1,0': { level: 3, work: 0 } } });
    expect(cellAt(root, '1,0').getAttribute('data-warmth')).toBe('0.97');
    expect(cellAt(root, '1,0').querySelector('.number.warmth')).toBeNull();
    expect(cellAt(root, '1,0').querySelectorAll('.pip')).toHaveLength(3);
    const honey = (key: string) => Number(/var\(--honey\) (\d+)%/.exec([...root.querySelectorAll<SVGPolygonElement>('.ground.comb polygon:not(.seam)')].find((p) => p.parentElement!.parentElement!.getAttribute('transform') === cellAt(root, key).getAttribute('transform'))!.getAttribute('style') ?? '')![1]);
    // 2,0 stands past 1,0, cooler than it.
    expect(honey('1,0')).toBeGreaterThan(honey('2,0'));
    expect(cellAt(root, '2,0').querySelector('.number.warmth')!.textContent).toBe(cellAt(root, '2,0').getAttribute('data-warmth'));
  });
});

describe('a shell cell in the Inspector (spec 02, Ledger and Inspector)', () => {
  it('leads with its hold, then the strike on it, when it falls and what it recovers, and its edges on a second line', async () => {
    // Propylaia, 20 bees: 8 soldiers strike 1,1 across both its edges, 4 at warmth 0.7 each: 5.6/s. Full hold 1 000,
    // recovering 2.5/s: falls on strike ⌈(100 − 2.5) ÷ (5.6 − 2.5)⌉ = ⌈31.5⌉ = 32.
    const s = withBrood(initialState(3), 20);
    const root = draw({ ...s, map: { ...s.map, cells: { ...s.map.cells, '1,1': { ...s.map.cells['1,1']!, hold: D(100) } } } });
    await click(cellAt(root, '1,1'));
    expect(inspector(root)).toEqual(['Cell · Propylaia’s · depth 2', 'Hold · 100 / 1\u2009000', 'Strike · 5.6/s', 'falls in · 0:32', 'recovers · 2.5/s', 'Edges · 4 of 4 · 4 of 4']);
    // #382: the lead's bar is as full as her hold of its full hold; the facts stand on one line, the edges on the second.
    expect(root.querySelector<HTMLElement>('.inspector .inspector-lead .meter i')!.style.width).toBe('10.0%');
    expect([...root.querySelectorAll('.inspector .inspector-facts .fact dt')].map((d) => d.textContent)).toEqual(['Strike', 'falls in', 'recovers']);
    expect(root.querySelector('.inspector .inspector-more dt')?.textContent).toBe('Edges');
    // The plate at the card's left is the cell's side: hers, in her hue.
    expect(root.querySelector('.inspector')?.getAttribute('data-side')).toBe('shell');
  });

  it('gives a front cell it doesn’t strike no strike and no edges; a cell harried, mended or elite says so', async () => {
    // 25 bees: 10 soldiers. 8 strike 1,1; 2,-1 and 2,0 have none. Deep in her ground, 7,0: no strike, no edges.
    const root = draw(withBrood(initialState(3), 25));
    await click(cellAt(root, '2,-1'));
    expect(inspector(root)!.slice(1)).toEqual(['Hold · 1\u2009000 / 1\u2009000', 'recovers · 2.5/s']);
    await click(cellAt(root, '7,0'));
    expect(inspector(root)).toHaveLength(3);
    // Her stout door is its card's heading, never a row; the mending cell's neighbour says so under its heading.
    await click(cellAt(root, '4,0'));
    expect(inspector(root)).toEqual(['Stout elite · Propylaia’s · depth 4 · holds ×1.5', 'Hold · 1\u2009500 / 1\u2009500', 'recovers · 3.7/s']);
    await click(cellAt(root, '5,-1'));
    expect(inspector(root)).toEqual(['Cell · Propylaia’s · depth 5 · mending beside it', 'Hold · 1\u2009000 / 1\u2009000', 'recovers · 5/s']);
    // 100 bees: 38 soldiers, 10 harrying 1,1.
    document.body.innerHTML = '';
    const harried = draw(withBrood(initialState(3), 100));
    await click(cellAt(harried, '1,1'));
    expect(inspector(harried)!.slice(1, -1)).toEqual(['Hold · 1\u2009000 / 1\u2009000', 'Strike · 5.6/s', 'falls in · 3:50', 'recovers · 1.2/s', 'harried by · 10']);
  });

  it('shows at most four facts and one second line for any cell', async () => {
    const root = draw(deepFront());
    for (const key of ['0,0', '1,0', '4,1', '5,0', LILITH_HEART]) {
      await click(cellAt(root, key));
      expect(root.querySelectorAll('.inspector .inspector-facts .fact').length, key).toBeLessThanOrEqual(4);
      expect(root.querySelectorAll('.inspector .inspector-more .fact').length, key).toBeLessThanOrEqual(1);
    }
  });
});
