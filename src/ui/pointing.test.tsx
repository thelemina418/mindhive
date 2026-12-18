// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { inspectorLines } from './inspect';
import { hiveFront, related, strikes, type GameState } from '../engine/engine';
import { crafted } from '../engine/ground.test-helper';
import { acted } from '../engine/cadence.test-helper';
import { inspectorText } from './inspector.test-helper';

/**
 * Pointing previews (philosophy, Look: pointing previews; DESIGN.md, The
 * Pointing Rule; #302): a mouse pointed at a cell previews it in the
 * Inspector, lifts it and lightly marks what it acts on; a click pins it.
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
    expect(ring.querySelector('[data-cell], [data-building], [data-rally], [data-struck]')).toBeNull();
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

  it('marks a front cell’s attackers: none for a held one, which nothing presses across an edge (her husks strike walls, #344), and the soldiers striking one of hers across each edge', async () => {
    const { root } = draw(striking);
    const held = hiveFront(striking)[0]!;
    await point(cell(root, held));
    expect(marked(root)).toEqual([]);
    // 1,1 is struck across both its edges, from 0,1 and 1,0 (#341).
    const hers = Object.keys(strikes(striking))[0]!;
    expect(hers).toBe('1,1');
    await point(cell(root, hers));
    expect(marked(root)).toEqual(related(seen(striking), hers));
    expect(marked(root)).toEqual(['0,1', '1,0']);
  });

  it('marks nothing for a cell that acts on none, and nothing once the pointer has left with nothing pinned', async () => {
    const { root } = draw(striking);
    await point(cell(root, '0,0'));
    expect(marked(root)).toEqual([]);
    await point(cell(root, Object.keys(strikes(striking))[0]!));
    expect(marked(root).length).toBeGreaterThan(0);
    await leave(root);
    expect(marked(root)).toEqual([]);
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
