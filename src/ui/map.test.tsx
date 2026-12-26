// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { rowReads } from './mark-rows.test-helper';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { alarmReadout, depthOf, frontWalls, HEART, initialState, type Cell, type GameState } from '../engine/engine';
import { D } from '../engine/num';
import { ringsOf } from './mapReading';
import { acted } from '../engine/cadence.test-helper';
import { army, broodOf, LILITH, LILITH_HEART, propylaiaHold } from '../engine/ground.test-helper';
import { FRONT, onFront } from '../engine/laying.test-helper';
import { Walls } from './frontArt';
import { LevelMark } from './mapArt';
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

/** `state` with a brood of `bees`, two in five of them soldiers, as many as the front can use. */
const withBrood = (state: GameState, bees: number): GameState => army({ ...state, hive: { ...state.hive, ...broodOf(bees) } });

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

  it('fills a deposit’s corners, three for ×4 and all six for ×8, and none on plain ground (#505)', () => {
    const root = draw(withCells({ '2,1': { yield: 4 }, '2,2': { yield: 8 }, '4,1': { yield: 1 } }));
    expect(cellAt(root, '2,1').querySelectorAll('.corner')).toHaveLength(3);
    expect(cellAt(root, '2,2').querySelectorAll('.corner')).toHaveLength(6);
    expect(cellAt(root, '4,1').querySelectorAll('.corner')).toHaveLength(0);
    const s = initialState(11, 'lilith');
    const corners = Object.values(s.map.cells).reduce((n, c) => n + (c.yield === 8 ? 6 : c.yield === 4 ? 3 : 0), 0);
    expect(draw(s).querySelectorAll('svg.map .corner')).toHaveLength(corners);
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
    expect([...root.querySelectorAll('.sigil')].filter((g) => !g.closest('.demon'))).toHaveLength(1);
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
    expect(inspector(root)).toEqual(['Deposit ×4 · Lilith’s · depth 3', 'Hold · 6\u2009047 / 6\u2009047', 'recovers · 15.1/s']);
    await click(cellAt(root, '1,0'));
    // 36 bees, every one a worker: the ×8 cell ranks first and fills its 4 places, making 4 × 0.1 × 8 = 3.2 honey/s, and of the 20 past the ground's 16 places 14.5 crowd it at a quarter, 2.9 more. No hold row: the hive's ground isn't pushed back.
    // Beside the Heart, where no raid strikes, it has no walls. Its second line is its comb (#442).
    expect(inspector(root)).toEqual(['Deposit ×8 · level 0 · the hive’s · depth 1 · on the front', 'To level 1 · 0 / 300', 'Workers · 4/4, 14 crowding', 'Honey · 6.10/s', 'Comb · level 0 · honey ×1 · next: 5 workers']);
  });

  it('names no deposit on a ×1 cell, and names both hearts', async () => {
    const root = draw(withCells({ '3,2': { yield: 1 } }));
    await click(cellAt(root, '3,2'));
    expect(inspector(root)).toEqual(['Cell · Lilith’s · depth 5', 'Hold · 8\u2009709 / 8\u2009709', 'recovers · 21.7/s']);
    await click(cellAt(root, LILITH_HEART));
    // Along the ground, round the slit and out along the spine to the hook: 17 (12 straight).
    expect(inspector(root)?.[0]).toBe('Lilith’s heart · depth 17');
    await click(cellAt(root, '0,0'));
    // Of a new game's 36 workers it fills its 4 places first, the nearest, 4 × 0.1 = 0.4 honey/s, and 5 of the 20 past the places crowd it, 0.12 more. It hatches 0.003 bees a second.
    expect(inspector(root)).toEqual(['Heart · the hive’s · depth 0', 'Hatching · 10.8/h', 'Workers · 4/4, 5 crowding', 'Honey · 0.52/s']);
  });

  it('shows a held cell’s posted workers and their honey, none on one with no post', async () => {
    /** What the cell is, and its workers and their honey. */
    const workers = (root: HTMLElement) => [inspector(root)![0]!.split(' · ')[0], ...inspector(root)!.filter((l) => /^(Workers|Honey) /.test(l))];
    // 20 bees: 8 soldiers, 12 workers. The ×4 cell 1,-1 takes 4 first (4 × 0.1 × 4 = 1.6 honey/s),
    // then the Heart, the nearest, then 1,0: 4, 4. No worker stands on 0,1, where the armoury is.
    const root = draw(withBrood(withCells({ '1,-1': { yield: 4 } }), 20));
    await click(cellAt(root, '1,-1'));
    expect(workers(root)).toEqual(['Deposit ×4', 'Workers · 4/4', 'Honey · 1.60/s']);
    await click(cellAt(root, '0,1'));
    expect(workers(root)).toEqual(['Armoury', 'Workers · 0/0', 'Honey · 0.00/s']);
    // 3 bees, all workers, all at the Heart.
    const crowded = draw({ ...initialState(3, 'lilith'), hive: { ...initialState(0, 'lilith').hive, ...broodOf(3) } });
    await click(cellAt(crowded, '1,0'));
    expect(workers(crowded)).toEqual(['Cell', 'Workers · 0/4', 'Honey · 0.00/s']);
    // 100 bees: as many soldiers as the front has places, 4 × 7 edges = 28; 72 workers on the three held cells
    // with no building, 24 each: 4 in its places, and 20 crowding at a quarter, 0.4 + 0.5 = 0.9 honey/s.
    const full = draw(withBrood(initialState(3, 'lilith'), 100));
    await click(cellAt(full, '0,0'));
    expect(inspector(full)).toEqual(['Heart · the hive’s · depth 0', 'Hatching · 10.8/h', 'Workers · 4/4, 20 crowding', 'Honey · 0.90/s']);
  });

  it('has no tooltips', () => {
    const root = draw(initialState(11, 'lilith'));
    expect(root.querySelectorAll('title, [title]')).toHaveLength(0);
  });
});

describe('the ledger (spec 02, Ledger and Inspector)', () => {
  it('reads honey with its rate, then the bee count: the castes are in the mix, and on their buildings’ rows (#368)', () => {
    const s = { ...withBrood(initialState(3, 'lilith'), 61.9), honey: D(12_480.7) };
    // 61 bees: 24 soldiers, 37 workers; three ×1 cells take 12 in their places and 25 crowding at a quarter, (12 + 6.25) × 0.1 = 1.8 honey/s; none stand under the armoury.
    const root = draw(s);
    expect(ledger(root)).toEqual(['Honey · 12\u2009480 · +1.8/s', 'Bees · 61 · +0.1/min']);
    expect(rowReads(root.querySelector('[aria-label="Buildings"]')).map((o) => o?.split(' · ').slice(0, 2).join(' · '))).toEqual(['Workers · 37', 'Nurses · 0', 'Builders · 0', 'Soldiers · 24', 'Chandlers · 0']);
  });

  it('reads the front’s word over the map (#368, #504)', () => {
    const s = { ...initialState(3, 'lilith'), hive: { ...initialState(0, 'lilith').hive, played: 700, gained: 650 } };
    const word = (root: HTMLElement) => root.querySelector('.watch [data-slot="front"] b')?.textContent;
    expect(word(draw(s))).toBe('Advancing');
    expect(word(draw({ ...s, hive: { ...s.hive, gained: null, lost: 650 } }))).toBe('Pushed back');
  });

  it('reads the rate as the posted workers make it', () => {
    const s = { ...withCells({ '1,0': { yield: 8 }, '1,-1': { yield: 8 } }), hive: { ...initialState(0, 'lilith').hive, ...broodOf(61) } };
    // 61 workers fill the 16 places: 2 × 4 × 8 + 8 × 1 = 72 yields × 0.1 = 7.2 honey/s. The 45 left crowd the four cells by worth,
    // 20 on each ×8 and 2.5 on each ×1, at a quarter: (40 × 8 + 5) × 0.025 = 8.1. On the 540 a new attempt on her starts with.
    expect(ledger(draw(s))[0]).toBe('Honey · 540 · +15.3/s');
  });
});

/** Every cell within depth 5 the hive's, and 4,1 (depth 6, ×4) at hold 2 211, with 100 bees, soldiers among them: ground no play reaches from a new game. */
function deepFront(): GameState {
  const s = initialState(3, 'lilith');
  const cells: Record<string, Partial<Cell>> = {};
  for (const key of Object.keys(s.map.cells)) if (depthOf(LILITH, key) <= 5) cells[key] = { side: 'hive', hold: D(100) };
  cells['4,1'] = { hold: D(2211.4), yield: 4 };
  return withBrood(withCells(cells), 100);
}

/** A cell's traces (a struck cell's two, or the hold's alone), or null with none. */
const traces = (root: HTMLElement, key: string) => cellAt(root, key).querySelector('.traces');
/** The number written in a cell, or null with none. */
const written = (root: HTMLElement, key: string) => cellAt(root, key).querySelector('text')?.textContent ?? null;

describe('the contest (DESIGN.md, the map)', () => {
  it('draws a struck cell’s hold round its edge, and its rings lit for how fast it falls against the whole of its hold (#505)', () => {
    // Propylaia, 400 bees: 28 soldiers fill every edge of her front, 4 an edge, each striking 1.08.
    // 1,1 and 2,-1: 1 102 of hold at 8.64 less 2.75 a second, 3:07 from full, past the 3 minutes of a third ring. 0,2 takes half the strike: 11:42.
    const root = draw(withBrood(initialState(11), 400));
    for (const [key, rings] of [['1,1', 2], ['2,-1', 2], ['0,2', 1]] as const) {
      const t = traces(root, key)!;
      expect(t.querySelectorAll('.trace'), key).toHaveLength(1);
      expect(t.querySelectorAll('.ring-mark'), key).toHaveLength(3);
      expect(t.querySelectorAll('.ring-mark.lit'), key).toHaveLength(rings);
      expect(t.getAttribute('data-rings'), key).toBe(String(rings));
      expect(t.getAttribute('data-hold'), key).toBe('1');
      expect(cellAt(root, key).getAttribute('data-struck')).toBe('true');
    }
    // The same strike on a cell half worn lights as many: the hold left is the line round the edge.
    const whole = initialState(11);
    const half = draw(withBrood({ ...whole, map: { ...whole.map, cells: { ...whole.map.cells, '1,1': { ...whole.map.cells['1,1']!, hold: D(propylaiaHold(2) / 2) } } } }, 400));
    expect(traces(half, '1,1')!.getAttribute('data-hold')).toBe('0.5');
    expect(traces(half, '1,1')!.getAttribute('data-rings')).toBe('2');
  });

  it('lights no ring on a cell that won’t fall, one past 10 minutes, two within them, three within 3', () => {
    expect([ringsOf(1000, -1), ringsOf(1000, 0), ringsOf(1000, 1000 / 601), ringsOf(1000, 1000 / 600), ringsOf(1000, 1000 / 181), ringsOf(1000, 1000 / 180)]).toEqual([0, 0, 1, 2, 2, 3]);
  });

  it('writes the time left in a cell that is falling, and nothing in one that is not struck', () => {
    const root = draw(withBrood(initialState(11), 400));
    // 1,1 and 2,-1: (1 102 − 2.75) ÷ (8.64 − 2.75) = 186.8 s.
    expect(written(root, '1,1')).toBe('3:07');
    expect(written(root, '2,-1')).toBe('3:07');
    expect(written(root, '0,2')).toMatch(/^\d+:\d\d$/);
    // In the middle of its rings, no mark standing there (#516).
    expect(cellAt(root, '1,1').querySelector('text.falls')!.getAttribute('y')).toBe('0');
    // With 25 bees (10 soldiers) only 1,1 is struck: 2,0, at its full hold, draws no trace and no number.
    const few = draw(withBrood(initialState(11), 25));
    expect(traces(few, '1,1')).not.toBeNull();
    expect(written(few, '1,1')).toMatch(/^\d+:\d\d$/);
    expect(traces(few, '2,0')).toBeNull();
    expect(written(few, '2,0')).toBeNull();
    expect(cellAt(few, '2,0').hasAttribute('data-struck')).toBe(false);
  });

  it('draws the hold’s trace alone on a cell short of its hold that nothing strikes, as long as the hold left', () => {
    const half = draw(withBrood(withCells({ '2,0': { hold: D(2520) } }), 0));
    const t = traces(half, '2,0')!;
    expect(t.getAttribute('data-hold')).toBe('0.5');
    expect(t.querySelectorAll('.trace')).toHaveLength(1);
    expect(t.querySelector('.trace.hold')!.getAttribute('style')).toContain('50.00 100');
    expect(t.querySelector('.rings')).toBeNull();
    expect(written(half, '2,0')).toBeNull();
    // Deep in her ground, at full hold: nothing.
    expect(traces(half, '3,-1')).toBeNull();
  });

  it('passes over a cell the soldiers cannot beat under Adamant II, the ground recovering ×1.4² (spec 06, Vows)', () => {
    // As above, each cell recovering × 1.4², 5.4/s: 1,1 and 2,-1 8.64 against 5.4; 0,2's 4.32
    // no longer beats it, and it is passed over: no trace, no time.
    const root = draw({ ...withBrood(initialState(11), 400), vows: { adamant: 2 } });
    // 1,1 has the 12 soldiers it left over as well: 1 102 at 11.88 less 5.4. 2,-1: at 8.64 less 5.4.
    expect(traces(root, '1,1')!.getAttribute('data-rings')).toBe('3');
    expect(traces(root, '2,-1')!.getAttribute('data-rings')).toBe('2');
    expect(traces(root, '0,2')).toBeNull();
    expect(written(root, '0,2')).toBeNull();
  });

  it('draws no trace on the hive’s ground, which nothing strikes across an edge (#340): her husks strike its walls of wax', () => {
    const s = onFront();
    const lilith = draw({ ...withBrood(s, 360), wax: Object.fromEntries(FRONT.map((key) => [key, 3 * alarmReadout(s)!.takes])) });
    expect(lilith.querySelectorAll('[data-cell].held .traces')).toHaveLength(0);
    // Each of the hive's cells of the front: three whole walls inked on its sides, counted from the top.
    for (const { key } of frontWalls(s)) {
      const walls = cellAt(lilith, key).querySelector('.walls')!;
      expect([walls.getAttribute('data-full'), walls.getAttribute('data-holds')], key).toEqual(['3', '3']);
      // One path inks all three, round the corners, so they meet rather than stop short of each other (#400).
      expect(walls.querySelectorAll('.wall'), key).toHaveLength(1);
      expect(walls.querySelector('.wall')!.getAttribute('data-walls'), key).toBe('3');
      expect(walls.querySelector('.wall')!.getAttribute('d')!.match(/[MLZ]/g), key).toEqual(['M', 'L', 'L', 'L']);
      expect(cellAt(lilith, key).querySelector('.laying, .room, .bite.falls'), key).toBeNull();
    }
    // The cells her next raid strikes carry her bite in outline: as many as its husks, each with a wall to stand one.
    expect(lilith.querySelectorAll('svg.map .bite')).toHaveLength(alarmReadout(s)!.size);
    // The Heart and the cells beside it are never struck: no walls. Propylaia sends no raids: none anywhere.
    for (const key of ['0,0', '1,0', '0,1']) expect(cellAt(lilith, key).querySelector('.walls'), key).toBeNull();
    expect(draw(initialState(11)).querySelector('.walls')).toBeNull();
  });

  it('inks a wall being laid thin with its wax along it, dots a wall the cell could hold, and fills her bite in a cell that falls to her next raid', () => {
    // By hand: 3,-1 with one whole wall and 55% of a second; 1,1 with 60% of one, short of the wax a husk takes; every other cell with three.
    const front = onFront();
    const { takes } = alarmReadout(front)!;
    const wax = Object.fromEntries(FRONT.map((key) => [key, (key === '3,-1' ? 1.55 : key === '1,1' ? 0.6 : 3) * takes]));
    const root = draw({ ...front, wax });
    const walls = cellAt(root, '3,-1').querySelector('.walls')!;
    // The wall and the wax laid along the side after it are one path: the wall's side, then on round the corner.
    expect(walls.querySelector('.wall')!.getAttribute('data-walls')).toBe('1');
    expect(walls.querySelector('.wall')!.getAttribute('d')!.match(/[MLZ]/g)).toEqual(['M', 'L', 'L']);
    expect(walls.querySelectorAll('.laying .frame')).toHaveLength(1);
    expect(walls.querySelector('.laying')!.getAttribute('data-laid')).toBe('0.55');
    expect(walls.getAttribute('data-part')).toBe('0.55');
    expect(walls.querySelectorAll('.room')).toHaveLength(1);
    // The least wax is struck first: 1,1 falls to it, its bite filled and cut into a side facing her; one with a wall never falls.
    const bite = cellAt(root, '1,1').querySelector('.bite')!;
    expect(bite.classList.contains('falls')).toBe(true);
    expect(Number(bite.getAttribute('data-bite'))).toBeGreaterThanOrEqual(0);
    expect(root.querySelectorAll('svg.map .bite.falls')).toHaveLength(1);
  });

  it('inks every side of a cell with six walls, as one closed path, and dots those it could hold', () => {
    // No cell holds more than three until Thick wax (#482): the drawing takes six.
    const drawn = (full: number) => {
      const el = document.createElement('div');
      render(<svg><Walls full={full} part={null} holds={6} /></svg>, el);
      return el.querySelector('.walls')!;
    };
    expect(drawn(6).querySelector('.wall')!.getAttribute('data-walls')).toBe('6');
    // One path round every side, closed, so the last wall meets the first at the top corner.
    expect(drawn(6).querySelector('.wall')!.getAttribute('d')!.match(/[MLZ]/g)).toEqual(['M', 'L', 'L', 'L', 'L', 'L', 'Z']);
    expect([drawn(3).querySelector('.wall')!.getAttribute('data-walls'), drawn(3).querySelectorAll('.room').length]).toEqual(['3', 3]);
  });

  it('marks a building’s level in bars under its mark, a short one for each and a long one for each five, and dashes one stopped, with none', () => {
    const s = initialState(11, 'lilith');
    const root = draw({ ...s, buildings: { ...s.buildings, nursery: { level: 12, cell: '1,-1' }, lodge: { level: 4, cell: '2,0' } } });
    const mark = (key: string, kind: string) => cellAt(root, key).querySelector(`[data-building="${kind}"]`)!;
    expect(mark('1,-1', 'nursery').querySelectorAll('[data-bars="12"] line')).toHaveLength(4);
    expect(mark('1,-1', 'nursery').hasAttribute('data-stopped')).toBe(false);
    // Each is its planet's symbol, one mark whichever way it stands (#497).
    for (const [key, kind] of [['1,-1', 'nursery'], ['2,0', 'lodge']] as const) expect(mark(key, kind).querySelectorAll(`[data-sign="${kind}"]`), kind).toHaveLength(1);
    // 2,0 is hers: the lodge on it is stopped.
    expect(mark('2,0', 'lodge').hasAttribute('data-stopped')).toBe(true);
    expect(mark('2,0', 'lodge').querySelector('.bars')).toBeNull();
  });

  it('shows Lilith fallen once her heart is taken', () => {
    expect(draw(initialState(11, 'lilith')).querySelector('.shell-heart.fallen')).toBeNull();
    expect(draw(withCells({ [LILITH_HEART]: { side: 'hive', hold: D(100) } })).querySelector('.shell-heart.fallen')).not.toBeNull();
  });
});

describe('levels on the map (DESIGN.md, the map)', () => {
  /** A cell's level marks: how many of each of ones, fives, tens and fifties. */
  const marked = (el: Element) => ['.pip:not(.five):not(.ten)', '.pip.five', '.pip.ten', '.pip-ring'].map((q) => el.querySelectorAll(q).length);

  it('marks each held cell’s level at its foot, the Heart’s too, and writes no number for it', () => {
    const root = draw({ ...initialState(11, 'lilith'), levels: { '0,1': { level: 1, work: 0 }, [HEART]: { level: 7, work: 0 } } });
    expect(cellAt(root, '0,1').getAttribute('data-level')).toBe('1');
    expect(marked(cellAt(root, '0,1'))).toEqual([1, 0, 0, 0]);
    expect(marked(cellAt(root, HEART))).toEqual([2, 1, 0, 0]);
    expect(marked(cellAt(root, '1,0'))).toEqual([0, 0, 0, 0]);
    // Her cells have none.
    expect(root.querySelectorAll('[data-level]')).toHaveLength(4);
    expect(cellAt(root, '0,1').querySelector('text')).toBeNull();
  });

  it('counts a level out like change, a dot, a pill for five, a hexagon for ten and a ringed one for fifty, so any level keeps to its cell', () => {
    const of = (level: number) => {
      const el = document.createElement('div');
      render(<svg><LevelMark level={level} /></svg>, el);
      return el;
    };
    expect([1, 3, 5, 12, 40, 47].map((l) => marked(of(l)))).toEqual([[1, 0, 0, 0], [3, 0, 0, 0], [0, 1, 0, 0], [2, 0, 1, 0], [0, 0, 4, 0], [0, 1, 4, 0]]);
    // 47 leaves out its two ones before it is drawn small: the Inspector gives the level.
    // A ringed hexagon is a hexagon with its ring.
    expect(marked(of(60))).toEqual([0, 0, 2, 1]);
  });

  it('draws the hive’s honey the same on every cell but the Heart', () => {
    const root = draw({ ...initialState(11, 'lilith'), levels: { '1,0': { level: 12, work: 0 } } });
    const fills = new Set([...root.querySelectorAll('.ground.comb polygon:not(.seam)')].map((p) => p.getAttribute('style')));
    expect(fills.size).toBe(1);
  });
});

describe('a shell cell in the Inspector (spec 02, Ledger and Inspector)', () => {
  it('leads with its hold, then the strike on it, when it falls and what it recovers, and its edges on a second line', async () => {
    // Propylaia, 20 bees: 8 soldiers strike 1,1 across both its edges, 4 on each, 1.08 a soldier: 8.64/s. Full hold 1 102,
    // recovering 2.75/s: falls on strike ⌈(100 − 2.75) ÷ (8.64 − 2.75)⌉ = ⌈16.5⌉ = 17.
    const s = withBrood(initialState(3), 20);
    const root = draw({ ...s, map: { ...s.map, cells: { ...s.map.cells, '1,1': { ...s.map.cells['1,1']!, hold: D(100) } } } });
    await click(cellAt(root, '1,1'));
    expect(inspector(root)).toEqual(['Cell · Propylaia’s · depth 2', 'Hold · 100 / 1\u2009101', 'Strike · 8.6/s', 'falls in · 0:17', 'recovers · 2.7/s', 'Edges · 4 of 4 · 4 of 4']);
    // #382: the lead's bar is as full as her hold of its full hold; the facts stand on one line, the edges on the second.
    expect(root.querySelector<HTMLElement>('.inspector .inspector-lead .meter i')!.style.width).toBe('9.1%');
    expect([...root.querySelectorAll('.inspector .inspector-facts .fact dt')].map((d) => d.textContent)).toEqual(['Strike', 'falls in', 'recovers']);
    expect(root.querySelector('.inspector .inspector-more dt')?.textContent).toBe('Edges');
    // The plate at the card's left is the cell's side: hers, in her hue.
    expect(root.querySelector('.inspector')?.getAttribute('data-side')).toBe('shell');
  });

  it('gives a front cell it doesn’t strike no strike and no edges, but why it waits (#483); a cell mended or a demon says so', async () => {
    // 25 bees: 10 soldiers. 8 strike 1,1; 2,-1 and 2,0 have none. Deep in her ground, 7,0: no strike, no edges.
    const root = draw(withBrood(initialState(3), 25));
    await click(cellAt(root, '2,-1'));
    expect(inspector(root)!.slice(1)).toEqual(['Hold · 1\u2009101 / 1\u2009101', 'recovers · 2.7/s', 'waits · every place taken wears 8.6/s']);
    await click(cellAt(root, '7,0'));
    expect(inspector(root)).toHaveLength(3);
    // Her Malphas door is its card's heading, never a row; the Buer's neighbour says so under its heading.
    await click(cellAt(root, '4,0'));
    expect(inspector(root)).toEqual(['Malphas · demon · Propylaia’s · depth 4 · holds ×3', 'Hold · 3\u2009679 / 3\u2009679', 'recovers · 9.1/s']);
    await click(cellAt(root, '5,-1'));
    expect(inspector(root)).toEqual(['Cell · Propylaia’s · depth 5 · a Buer beside it', 'Hold · 1\u2009293 / 1\u2009293', 'recovers · 6.4/s']);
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
