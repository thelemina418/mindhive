// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { inspectorLines } from './inspect';
import { related, strikePlanOf, strikes, type GameState } from '../engine/engine';
import { weightOf } from './Arrows';
import { crafted } from '../engine/ground.test-helper';
import { acted } from '../engine/cadence.test-helper';
import { inspectorText } from './inspector.test-helper';

/**
 * Pointing previews (philosophy, Look: pointing previews; DESIGN.md, The
 * Pointing Rule; #302): a mouse pointed at a cell previews it in the
 * Inspector, lifts it, lightly marks what its building acts on and draws
 * its strike in arrows (ADR 0025); a click pins it.
 */

// A new game's hive with 2,0 (a ×8 deposit) and 2,-1 taken, and 60 bees: a front with soldiers striking.
const ground = crafted({ '2,0': { side: 'hive' }, '2,-1': { side: 'hive' } }, 60, 'lilith');
/** `ground` with 2,0 and 2,-1, held beside 1,0, made deposits by hand. */
const deposits = crafted({ '2,0': { side: 'hive', yield: 4 }, '2,-1': { side: 'hive', yield: 8 } }, 60, 'lilith');
// Propylaia's ground at the start with 60 bees: Lilith's cold front can't be struck, hers can (#341).
const striking = crafted({}, 60, 'propylaia');
const seen = (s: GameState): GameState => acted(s, { type: 'seeOpening', at: 0 });

function draw(state: GameState) {
  const root = document.createElement('div');
  document.body.append(root);
  const selected = signal<string | null>(null);
  render(
    <App state={signal(seen(state))} dispatch={() => {}} now={() => 0} view={signal<View>('hive')} selected={selected} saves={{ exportText: () => '', importText: () => true, clearSave: () => {} }} />,
    root,
  );
  return { root, selected };
}

const settle = () => new Promise((r) => setTimeout(r, 0));
const cell = (root: Element, key: string) => root.querySelector<SVGElement>(`svg.map [data-cell="${key}"]`)!;
const lines = (root: Element) => inspectorText(root) ?? [];
const ringed = (root: Element) => [...root.querySelectorAll('svg.map .pointed')].map((g) => g.getAttribute('data-pointed'));
const arrows = (root: Element) => [...root.querySelectorAll('svg.map .arrows [data-arrow]')].map((g) => g.getAttribute('data-arrow')).sort();
const marked = (root: Element) => [...root.querySelectorAll('svg.map .related [data-related]')].map((g) => g.getAttribute('data-related')).sort();
async function point(el: Element, pointerType = 'mouse') {
  el.dispatchEvent(new PointerEvent('pointerenter', { pointerType, bubbles: false }));
  await settle();
}
async function leave(root: Element) {
  root.querySelector('svg.map')!.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse', bubbles: false }));
  await settle();
}
async function click(el: Element) {
  el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  await settle();
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('pointing at a cell with a mouse (#302)', () => {
  it('previews it in the Inspector without pinning it, and leaving the map empties it again', async () => {
    const { root, selected } = draw(ground);
    await point(cell(root, '2,0'));
    expect(lines(root)).toEqual(inspectorLines(seen(ground), '2,0'));
    expect(selected.value).toBeNull();
    await leave(root);
    expect(lines(root)).toEqual([]);
    expect(root.querySelector('[aria-label="Inspector"]')?.hasAttribute('data-empty')).toBe(true);
  });

  it('draws a loose pencil ring round it, over every cell, which takes no pointer and moves no cell', async () => {
    const { root } = draw(ground);
    expect(ringed(root)).toEqual([]);
    const before = cell(root, '1,0').getAttribute('transform');
    await point(cell(root, '1,0'));
    expect(ringed(root)).toEqual(['1,0']);
    const ring = root.querySelector('svg.map .pointed')!;
    expect(ring.querySelector('.pencil ellipse.line')).not.toBeNull();
    // Above every cell: after the last of them in the drawing.
    const cells = root.querySelectorAll('svg.map [data-cell]');
    expect(cells[cells.length - 1]!.compareDocumentPosition(ring) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(ring.getAttribute('aria-hidden')).toBe('true');
    // The ring carries none of the cells' data, and the cell stays where it was: nothing is drawn twice or lifted.
    expect(ring.querySelector('[data-cell], [data-building], [data-beeline-end], [data-struck]')).toBeNull();
    expect(cell(root, '1,0').getAttribute('transform')).toBe(before);
    // It is not the selected cell's full outline.
    expect(root.querySelector('svg.map .picked')).toBeNull();
  });

  it('keeps a click’s pin: pointing elsewhere previews, and leaving the map shows the pinned cell again', async () => {
    const { root, selected } = draw(ground);
    await click(cell(root, '0,0'));
    expect(selected.value).toBe('0,0');
    await point(cell(root, '2,0'));
    expect(lines(root)).toEqual(inspectorLines(seen(ground), '2,0'));
    expect(selected.value).toBe('0,0');
    await leave(root);
    expect(lines(root)).toEqual(inspectorLines(seen(ground), '0,0'));
    // The pinned cell keeps its bright outline, unlifted.
    expect(cell(root, '0,0').querySelector('.picked')).not.toBeNull();
    expect(ringed(root)).toEqual([]);
  });

  it('rings the held deposits beside a nectary, more lightly', async () => {
    const s = { ...deposits, buildings: { '1,0': 'nectary' as const } };
    const { root } = draw(s);
    await point(cell(root, '1,0'));
    expect(marked(root)).toEqual(related(seen(s), '1,0').sort());
    expect(marked(root)).toEqual(['2,-1', '2,0']);
    expect(root.querySelectorAll('svg.map .related .pencil.light')).toHaveLength(2);
  });

  it('draws an arrow across each edge striking a cell of hers, heavier for more soldiers, and no ring on the cells that strike it (ADR 0025)', async () => {
    const { root } = draw(striking);
    // 1,1 is struck across both its edges, from 0,1 and 1,0 (#341).
    const hers = Object.keys(strikes(striking))[0]!;
    expect(hers).toBe('1,1');
    expect(arrows(root)).toEqual([]);
    await point(cell(root, hers));
    expect(arrows(root)).toEqual(['0,1>1,1', '1,0>1,1']);
    expect(marked(root)).toEqual([]);
    // Pointing at a cell of the hive's draws its arrows out.
    await point(cell(root, '0,1'));
    expect(arrows(root)).toContain('0,1>1,1');
    for (const a of arrows(root)) expect(a!.startsWith('0,1>')).toBe(true);
    // The weight is the soldiers': more of them, a heavier arrow, to a most.
    expect([1, 2, 4, 6, 40].map(weightOf)).toEqual([0.75, 1, 1.5, 2, 2]);
    const plan = strikePlanOf(seen(striking)).front.find((c) => c.key === hers)!;
    for (const e of plan.edges) expect(root.querySelector(`svg.map [data-arrow="${e.from}>${hers}"]`)?.getAttribute('data-weight') ?? weightOf(e.soldiers).toFixed(2)).toBe(weightOf(e.soldiers).toFixed(2));
    // An arrow is a drawing, with no number in it.
    expect(root.querySelector('svg.map .arrows text')).toBeNull();
  });

  it('draws the arrows for a cell focused by keyboard and for the selected cell, and none once nothing is inspected', async () => {
    const { root, selected } = draw(striking);
    const hers = Object.keys(strikes(striking))[0]!;
    cell(root, hers).focus();
    await settle();
    expect(arrows(root)).toEqual(['0,1>1,1', '1,0>1,1']);
    cell(root, hers).blur();
    await settle();
    expect(arrows(root)).toEqual([]);
    await click(cell(root, hers));
    expect(selected.value).toBe(hers);
    expect(arrows(root)).toEqual(['0,1>1,1', '1,0>1,1']);
    // A cell nothing strikes and that strikes nothing draws none.
    await point(cell(root, '0,0'));
    expect(arrows(root)).toEqual([]);
    await leave(root);
    expect(arrows(root)).toEqual(['0,1>1,1', '1,0>1,1']);
  });

  it('lets an arrow take the place of its edge’s count, which is the Inspector’s while it reads that cell', async () => {
    // 15 bees: too few soldiers to fill the edges they strike across, so an edge carries its count, until its cell is pointed at.
    const short = crafted({}, 15, 'propylaia');
    const { root } = draw(short);
    const counted = [...root.querySelectorAll('svg.map .edge[data-edge]')].map((g) => g.getAttribute('data-edge')!);
    expect(counted.length).toBeGreaterThan(0);
    const to = counted[0]!.split('>')[1]!;
    await point(cell(root, to));
    expect(root.querySelector(`svg.map .edge[data-edge="${counted[0]}"]`)).toBeNull();
    expect(arrows(root)).toContain(counted[0]);
    await leave(root);
    expect(root.querySelector(`svg.map .edge[data-edge="${counted[0]}"]`)).not.toBeNull();
  });

  it('adds no tooltip, no floating card and no words on the map', async () => {
    const { root } = draw({ ...ground, buildings: { '1,0': 'nursery' } });
    const before = root.querySelector('svg.map')!.textContent;
    await point(cell(root, '1,0'));
    expect(root.querySelectorAll('title, [title]')).toHaveLength(0);
    expect(root.querySelector('svg.map')!.textContent).toBe(before);
    expect(root.querySelectorAll('[role="tooltip"], .tooltip')).toHaveLength(0);
  });
});

describe('a tap on touch (#302)', () => {
  it('neither previews nor rings: the tap selects, and the selected cell takes its full ink outline', async () => {
    const { root, selected } = draw(ground);
    await point(cell(root, '2,0'), 'touch');
    expect(lines(root)).toEqual([]);
    expect(ringed(root)).toEqual([]);
    await click(cell(root, '2,0'));
    expect(selected.value).toBe('2,0');
    expect(lines(root)).toEqual(inspectorLines(seen(ground), '2,0'));
    expect(cell(root, '2,0').querySelector('.picked')).not.toBeNull();
    expect(ringed(root)).toEqual([]);
  });

  it('marks what the selected cell acts on, as the pointed one would', async () => {
    const s = { ...deposits, buildings: { '1,0': 'nectary' as const } };
    const { root } = draw(s);
    await click(cell(root, '1,0'));
    expect(marked(root)).toEqual(['2,-1', '2,0']);
    expect(marked(root)).toEqual(related(seen(s), '1,0').sort());
  });
});
