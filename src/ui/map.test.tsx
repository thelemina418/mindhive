// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { rowReads } from './mark-rows.test-helper';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { unrestReadout, depthOf, frontWalls, HEART, initialState, TUNING, type Cell, type GameState } from '../engine/engine';
import { D } from '../engine/num';
import { ringsOf } from './mapReading';
import { acted } from '../engine/cadence.test-helper';
import { army, broodOf, LILITH, LILITH_HEART, propylaiaHold } from '../engine/ground.test-helper';
import { FRONT, onFront } from '../engine/laying.test-helper';
import { Walls } from './frontArt';
import { cornerFills, LevelMark } from './mapArt';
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
  it('draws all 58 cells of the shell’s formation, the hive’s ground as comb and the shell’s as one mass, and nothing on a gap', () => {
    const root = draw(initialState(11, 'lilith'));
    expect(root.querySelectorAll('[data-cell]')).toHaveLength(58);
    expect(root.querySelectorAll('[data-cell].held')).toHaveLength(4);
    expect(root.querySelectorAll('[data-cell].shell')).toHaveLength(54);
    // The slit's gaps (spec 02, Formations): no cell, no fill, nothing to click.
    for (const gap of ['3,0', '4,0', '4,-1', '3,1']) expect(root.querySelector(`[data-cell="${gap}"]`), gap).toBeNull();
  });

  it('counts a comb out on its deposit’s corners, round and round, to three rounds (#597)', () => {
    expect([0, 1, 3, 4, 9, 12].map((level) => cornerFills(3, level))).toEqual([[0, 0, 0], [1, 0, 0], [1, 1, 1], [2, 1, 1], [3, 3, 3], [3, 3, 3]]);
    expect(cornerFills(6, 7)).toEqual([2, 1, 1, 1, 1, 1]);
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

  it('lights what a cell pays once it is in the hive’s reach, beside a held one, and says so (#547)', () => {
    const cells = { '2,1': { yield: 4 }, '4,1': { yield: 4 } } as const;
    const lit = (root: HTMLElement) => ['2,1', '4,1'].map((key) => [cellAt(root, key).hasAttribute('data-reached'), cellAt(root, key).getAttribute('aria-label')!.includes('in reach')]);
    expect(lit(draw(withCells({ ...cells, '1,1': { side: 'hive' } })))).toEqual([[true, true], [false, false]]);
    expect(lit(draw(withCells({ ...cells, '2,1': { yield: 4, side: 'hive' }, '4,2': { side: 'hive' } })))).toEqual([[false, false], [true, true]]);
  });

  it('draws the shell’s ground in its hue, darker the deeper, flat: nothing is drawn through it', () => {
    const root = draw(initialState(11, 'lilith'));
    const fill = (key: string) => [...root.querySelectorAll<SVGPolygonElement>('.ground.mass polygon')].find((p) => p.parentElement!.parentElement!.getAttribute('transform') === cellAt(root, key).getAttribute('transform'))!.style.fill;
    // Each fill holds the shell's colour on the light sheet and on the dark one (`light-dark(…)`): darker the deeper on both.
    const drawn = (key: string) => fill(key).match(/#[0-9a-f]{6}/gi)!;
    expect(drawn('2,0')).toHaveLength(2);
    for (const sheet of [0, 1]) expect(luminance(drawn('2,0')[sheet]!)).toBeGreaterThan(luminance(drawn('10,0')[sheet]!));
    expect(root.querySelector('svg.map')!.getAttribute('style')).toContain('--shell: #94568d');
    expect(root.querySelector('.watermark')).toBeNull();
    // The shell's sigil stands in its heart alone.
    expect([...root.querySelectorAll('.sigil')].filter((g) => !g.closest('.demon'))).toHaveLength(1);
  });

  it('marks Lilith’s heart from the first frame', () => {
    const root = draw(initialState(11, 'lilith'));
    expect(root.querySelectorAll('.shell-heart')).toHaveLength(1);
    expect(cellAt(root, LILITH_HEART).querySelector('.shell-heart')).not.toBeNull();
  });

  it('shows no Inspector until a cell is clicked, then its card: what it is, whose and its depth, its lead and its facts', async () => {
    const root = draw(withCells({ '2,1': { yield: 4 }, '1,0': { yield: 8 } }));
    expect(root.querySelector('.map-foot > .inspector.card')?.getAttribute('data-card')).toBe('raise');
    await click(cellAt(root, '2,1'));
    expect(inspector(root)).toEqual(['Deposit ×4 · Galleria’s · depth 3', 'Hold · 8\u2009193 / 8\u2009193', 'Recovers · 20.4/s']);
    await click(cellAt(root, '1,0'));
    // 36 bees, every one a worker: the ×8 cell ranks first and fills its 4 places, making 4 × 0.1 × 8 = 3.2 honey/s, and of the 20 past the ground's 16 places 14.5 crowd it at a quarter, 2.9 more. No hold row: the hive's ground isn't pushed back.
    // Beside the Heart, where no surge strikes, it has no walls. Its second line is its comb (#442).
    expect(inspector(root)).toEqual(['Deposit ×8 · level 0 · the hive’s · depth 1 · on the front', 'To level 1 · 0 / 300', 'Workers · 4/4, 14 crowding', 'Honey · 6.10/s', 'Comb · level 0 · honey ×1 · next: 5 workers']);
  });

  it('names no deposit on a ×1 cell, and names both hearts', async () => {
    const root = draw(withCells({ '3,2': { yield: 1 } }));
    await click(cellAt(root, '3,2'));
    expect(inspector(root)).toEqual(['Cell · Galleria’s · depth 5', 'Hold · 13\u2009215 / 13\u2009215', 'Recovers · 33/s']);
    await click(cellAt(root, LILITH_HEART));
    // Along the ground, round the slit and out along the spine to the hook: 17 (12 straight).
    expect(inspector(root)?.[0]).toBe('Galleria’s heart · depth 17');
    await click(cellAt(root, '0,0'));
    // Of a new game's 36 workers it fills its 4 places first, the nearest, 4 × 0.1 = 0.4 honey/s, and 5 of the 20 past the places crowd it, 0.12 more. It hatches 0.003 bees a second.
    expect(inspector(root)).toEqual(['Heart · the hive’s · depth 0', 'Hatching · 10.8/h', 'Workers · 4/4, 5 crowding', 'Honey · 0.52/s']);
  });

  it('shows a held cell’s posted workers and their honey, none on one with no post', async () => {
    /** What the cell is, and its workers and their honey. */
    const workers = (root: HTMLElement) => [inspector(root)![0]!.split(' · ')[0], ...inspector(root)!.filter((l) => /^(Workers|Honey) /.test(l))];
    // 20 bees: 8 soldiers, 12 workers. The ×4 cell 1,-1 takes 4 first (4 × 0.1 × 4 = 1.6 honey/s),
    // then the Heart, the nearest, then 0,1: 4, 4.
    const root = draw(withBrood(withCells({ '1,-1': { yield: 4 } }), 20));
    await click(cellAt(root, '1,-1'));
    expect(workers(root)).toEqual(['Deposit ×4', 'Workers · 4/4', 'Honey · 1.60/s']);
    await click(cellAt(root, '0,1'));
    expect(workers(root)).toEqual(['Cell', 'Workers · 4/4', 'Honey · 0.40/s']);
    // 3 bees, all workers, all at the Heart.
    const crowded = draw({ ...initialState(3, 'lilith'), hive: { ...initialState(0, 'lilith').hive, ...broodOf(3) } });
    await click(cellAt(crowded, '1,0'));
    expect(workers(crowded)).toEqual(['Cell', 'Workers · 0/4', 'Honey · 0.00/s']);
    // 100 bees: as many soldiers as the front has places, 4 × 7 edges = 28; 72 workers on the four held cells,
    // 18 each: 4 in its places, and 14 crowding at a quarter, 0.4 + 0.35 = 0.75 honey/s.
    const full = draw(withBrood(initialState(3, 'lilith'), 100));
    await click(cellAt(full, '0,0'));
    expect(inspector(full)).toEqual(['Heart · the hive’s · depth 0', 'Hatching · 10.8/h', 'Workers · 4/4, 14 crowding', 'Honey · 0.75/s']);
  });

  it('has no tooltips', () => {
    const root = draw(initialState(11, 'lilith'));
    expect(root.querySelectorAll('title, [title]')).toHaveLength(0);
  });
});

describe('the ledger (spec 02, Ledger and Inspector)', () => {
  it('reads honey with its rate, then the bee count: the castes are in the mix, and on their buildings’ rows (#368)', () => {
    const s = { ...withBrood(initialState(3, 'lilith'), 61.9), honey: D(12_480.7) };
    // 61 bees: 24 soldiers, 37 workers; four ×1 cells take 16 in their places and 21 crowding at a quarter, (16 + 5.25) × 0.1 = 2.1 honey/s.
    const root = draw(s);
    expect(ledger(root)).toEqual(['Honey · 12\u2009480 · +2.1/s', 'Bees · 61 · +0.1/min']);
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
    // 20 on each ×8 and 2.5 on each ×1, at a quarter: (40 × 8 + 5) × 0.025 = 8.1. On the 540 a new attempt on it starts with.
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
  it('draws a struck cell’s hold round its edge, and lights its rings for how fast it falls against the whole of its hold (#505)', () => {
    // Propylaia, 400 bees: 28 soldiers fill every edge of its front, 4 an edge, each striking 1.08.
    // 1,1 and 2,-1: 1 102 of hold at 8.64 less 2.75 a second, 3:07 from full, past the 3 minutes of a third ring. 0,2 takes half the strike: 11:42.
    const root = draw(withBrood(initialState(11), 400));
    for (const [key, rings] of [['1,1', 2], ['2,-1', 2], ['0,2', 1]] as const) {
      const t = traces(root, key)!;
      expect(t.querySelectorAll('.trace'), key).toHaveLength(1);
      expect(cellAt(root, key).querySelectorAll('.ring-mark'), key).toHaveLength(3);
      expect(cellAt(root, key).querySelectorAll('.ring-mark.lit'), key).toHaveLength(rings);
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
    // 1,1 and 2,-1: (1 558 − 3.9) ÷ (8.64 − 3.9) = 327.6 s.
    expect(written(root, '1,1')).toBe('328');
    expect(written(root, '2,-1')).toBe('328');
    expect(written(root, '0,2')).toMatch(/^\d+[mh]?$/);
    // In its middle, whatever stands there (#552).
    expect(cellAt(root, '1,1').querySelector('text.falls')!.getAttribute('y')).toBe('0');
    // With 25 bees (10 soldiers) only 1,1 is struck: 2,0, at its full hold, draws no trace and no number.
    const few = draw(withBrood(initialState(11), 25));
    expect(traces(few, '1,1')).not.toBeNull();
    expect(written(few, '1,1')).toMatch(/^\d+[mh]?$/);
    expect(traces(few, '2,0')).toBeNull();
    expect(written(few, '2,0')).toBeNull();
    expect(cellAt(few, '2,0').hasAttribute('data-struck')).toBe(false);
  });

  it('draws the hold’s trace alone on a cell short of its hold that nothing strikes, as long as the hold left', () => {
    const half = draw(withBrood(withCells({ '2,0': { hold: D(3225.8) } }), 0));
    const t = traces(half, '2,0')!;
    expect(t.getAttribute('data-hold')).toBe('0.5');
    expect(t.querySelectorAll('.trace')).toHaveLength(1);
    expect(t.querySelector('.trace.hold')!.getAttribute('style')).toContain('50.00 100');
    expect(cellAt(half, '2,0').querySelector('.rings')).toBeNull();
    expect(written(half, '2,0')).toBeNull();
    // Deep in the shell's ground, at full hold: nothing.
    expect(traces(half, '3,-1')).toBeNull();
  });

  it('passes over a cell the soldiers cannot beat', () => {
    // As above, each cell recovering × 1.96, 6.5/s: 1,1 and 2,-1 8.64 against 6.5; 0,2's 4.32
    // no longer beats it, and it is passed over: no trace, no time.
    const recovery = TUNING.recovery as { shell: number }, { shell } = recovery;
    recovery.shell = shell * 1.96;
    const root = draw(withBrood(initialState(11), 400));
    recovery.shell = shell;
    // 1,1 has the 12 soldiers it left over as well: 1 325 at 11.88 less 6.5. 2,-1: at 8.64 less 6.5, past 10 minutes.
    expect(traces(root, '1,1')!.getAttribute('data-rings')).toBe('2');
    expect(traces(root, '2,-1')!.getAttribute('data-rings')).toBe('1');
    expect(traces(root, '0,2')).toBeNull();
    expect(written(root, '0,2')).toBeNull();
  });

  it('draws no trace on the hive’s ground, which nothing strikes across an edge (#340): the shell’s husks strike its walls of wax', () => {
    const s = onFront();
    const lilith = draw({ ...withBrood(s, 360), wax: Object.fromEntries(FRONT.map((key) => [key, 3 * unrestReadout(s)!.takes])) });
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
    // The cells the shell's next surge strikes carry its bite in outline: as many as its husks, each with a wall to stand one.
    expect(lilith.querySelectorAll('svg.map .bite')).toHaveLength(unrestReadout(s)!.size);
    // The Heart and the cells beside it are never struck: no walls. Propylaia sends no surges: none anywhere.
    for (const key of ['0,0', '1,0', '0,1']) expect(cellAt(lilith, key).querySelector('.walls'), key).toBeNull();
    expect(draw(initialState(11)).querySelector('.walls')).toBeNull();
  });

  it('inks a wall being laid thin with its wax along it, dots a wall the cell could hold, and fills the shell’s bite in a cell that falls to its next surge', () => {
    // By hand: 3,-1 with one whole wall and 55% of a second; 1,1 with 60% of one, short of the wax a husk takes; every other cell with three.
    const front = onFront();
    const { takes } = unrestReadout(front)!;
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
    // The least wax is struck first: 1,1 falls to it, its bite filled and cut into a side facing the shell; one with a wall never falls.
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

  it('shows Lilith fallen once its heart is taken', () => {
    expect(draw(initialState(11, 'lilith')).querySelector('.shell-heart.fallen')).toBeNull();
    expect(draw({ ...withCells({ [LILITH_HEART]: { side: 'hive', hold: D(100) } }), told: ['lilith-after'] }).querySelector('.shell-heart.fallen')).not.toBeNull();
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
    // The shell's cells have none.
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
    const fills = new Set([...root.querySelectorAll('.ground.comb polygon')].map((p) => p.getAttribute('style')));
    expect(fills.size).toBe(1);
  });
});

describe('a shell cell in the Inspector (spec 02, Ledger and Inspector)', () => {
  it('leads with its hold, then the sum of the strike on it and what it recovers, when it falls, and the soldiers there', async () => {
    // Propylaia, 20 bees: 8 soldiers strike 1,1 across both its edges, 4 on each, 1.08 a soldier: 8.64/s. Full hold 1 558,
    // recovering 3.9/s: falls on strike ⌈(100 − 3.9) ÷ (8.64 − 3.9)⌉ = ⌈20.3⌉ = 21.
    const s = withBrood(initialState(3), 20);
    const root = draw({ ...s, map: { ...s.map, cells: { ...s.map.cells, '1,1': { ...s.map.cells['1,1']!, hold: D(100) } } } });
    await click(cellAt(root, '1,1'));
    expect(inspector(root)).toEqual(['Cell · the Gate’s · depth 2', 'Hold · 100 / 1\u2009558', 'Strike 8.6 − Recovers 3.9 = 4.7/s · falls in 21 s', 'Soldiers · 8/8']);
    // #382: the lead's bar is as full as the shell's hold of its full hold.
    expect(root.querySelector<HTMLElement>('.inspector .inspector-lead .meter i')!.style.width).toBe('6.4%');
    // A soldier's mark stands by its strike in the sum, and by its name among the bees.
    expect(root.querySelectorAll('.inspector .caste-mark[data-caste="soldier"]')).toHaveLength(2);
    // The plate at the card's left is the cell's side: the shell's, in its hue.
    expect(root.querySelector('.inspector')?.getAttribute('data-side')).toBe('shell');
  });

  it('gives a front cell it doesn’t strike what every place taken would do there (#483); a cell mended or a demon says so', async () => {
    // 25 bees: 10 soldiers. 8 strike 1,1; 2,-1 and 2,0 have none. Deep in the shell's ground, 7,0: no strike, no edges.
    const root = draw(withBrood(initialState(3), 25));
    await click(cellAt(root, '2,-1'));
    expect(inspector(root)!.slice(1)).toEqual(['Hold · 1\u2009558 / 1\u2009558', 'Every place taken 8.6 − Recovers 3.9 = 4.7/s · waits · would fall in 328 s', 'Soldiers · 0/8']);
    await click(cellAt(root, '7,0'));
    expect(inspector(root)).toHaveLength(3);
    // The shell's Malphas door is its card's heading, never a row; the Buer's neighbour says so under its heading.
    await click(cellAt(root, '4,0'));
    expect(inspector(root)).toEqual(['Malphas · demon · the Gate’s · depth 4 · holds ×3', 'Hold · 5\u2009203 / 5\u2009203', 'Recovers · 13/s']);
    await click(cellAt(root, '5,-1'));
    expect(inspector(root)).toEqual(['Cell · the Gate’s · depth 5 · a Buer beside it', 'Hold · 1\u2009829 / 1\u2009829', 'Recovers · 9.1/s']);
  });

  it('shows at most four facts, its second line among them, for any cell', async () => {
    const root = draw(deepFront());
    for (const key of ['0,0', '1,0', '4,1', '5,0', LILITH_HEART]) {
      await click(cellAt(root, key));
      expect(root.querySelectorAll('.inspector .inspector-facts .fact').length, key).toBeLessThanOrEqual(4);
    }
  });
});
