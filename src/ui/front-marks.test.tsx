// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { initialState, type GameState } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { broodOf } from '../engine/ground.test-helper';

/**
 * The strike across edges as the map marks it (`docs/design/dance-floor.md`,
 * The map; #341, #367): soldiers striking against how many may on an edge
 * that is not full, her elites each by a mark of its own, the soldiers that
 * harry as hollow darts across the edge, and no word over any cell.
 */

function draw(state: GameState) {
  const root = document.createElement('div');
  document.body.append(root);
  render(
    <App
      state={signal(acted(state, { type: 'seeOpening', at: 0 }))}
      dispatch={() => {}}
      now={() => 0}
      view={signal<View>('hive')}
      selected={signal<string | null>(null)}
      saves={{ exportText: () => '', importText: () => true, clearSave: () => {} }}
    />,
    root,
  );
  return root;
}

const withBrood = (state: GameState, bees: number): GameState => ({ ...state, hive: { ...state.hive, ...broodOf(bees) } });
const edge = (root: Element, from: string, to: string) => root.querySelector<SVGGElement>(`svg.map [data-edge="${from}>${to}"]`);
const read = (el: Element | null) => el && [el.textContent, el.getAttribute('data-soldiers'), el.getAttribute('data-may')];

afterEach(() => {
  document.body.innerHTML = '';
});

describe('the strike on the map (#341, #367)', () => {
  it('writes the soldiers striking across an edge against how many may, only on an edge struck across and not full', () => {
    // 15 bees, 6 soldiers: 4 fill the edge from 0,1 into 1,1, and 2 of the 4 that may strike across the edge from 1,0.
    const root = draw(withBrood(initialState(3), 15));
    expect(read(edge(root, '1,0', '1,1'))).toEqual(['2/4', '2', '4']);
    // On a disc of the sheet, across the edge.
    expect(edge(root, '1,0', '1,1')!.querySelector('circle')).not.toBeNull();
    // A full edge carries no count, nor one nothing strikes across, nor a wall inside the hive.
    expect(edge(root, '0,1', '1,1')).toBeNull();
    expect(edge(root, '1,-1', '2,-2')).toBeNull();
    expect(edge(root, '0,0', '0,1')).toBeNull();
    expect(root.querySelectorAll('svg.map [data-edge]')).toHaveLength(1);
  });

  it('writes no count once every edge struck across is full', () => {
    // 100 bees: round(40% × 100) = 40 soldiers, past the front's room of 28.
    const root = draw(withBrood(initialState(3), 100));
    expect(root.querySelectorAll('svg.map [data-edge]')).toHaveLength(0);
  });

  it('marks each of her elites by a mark of its own from the first tending, and writes no word for it', () => {
    const root = draw(initialState(3));
    const elites = [...root.querySelectorAll('svg.map [data-elite]')].map((e) => [e.closest('[data-cell]')!.getAttribute('data-cell'), e.getAttribute('data-elite'), e.textContent]).sort();
    expect(elites).toEqual([
      ['4,0', 'stout', ''],
      ['5,1', 'close', ''],
      ['6,-1', 'mending', ''],
    ]);
    // A solid block, two brackets, a cross in a dotted ring: no two drawn alike.
    const drawn = (kind: string) => [...root.querySelectorAll(`svg.map [data-elite="${kind}"] > *`)].map((e) => `${e.tagName}.${e.getAttribute('class') ?? ''}`).join(' ');
    expect(new Set(['stout', 'close', 'mending'].map(drawn)).size).toBe(3);
    expect(drawn('stout')).toBe('polygon.block');
    expect(drawn('mending')).toBe('path.cross circle.dotted');
  });

  it('stands the soldiers that harry across the edge of the cell the push points at, hollow', () => {
    // 100 bees: 4 builders, round(40% × 96) = 38 soldiers; the front's room is 28, so 10 harry 1,1, the lead.
    const s = initialState(3);
    const root = draw({ ...s, hive: { ...s.hive, brood: 100, builders: 4, nurses: 0 } });
    const harriers = [...root.querySelectorAll<SVGGElement>('svg.map .bee.harrier')];
    // Ten, as one large dart.
    expect(harriers.map((h) => h.getAttribute('class'))).toEqual(['bee harrier t10']);
    // Filled with the ground it stands over, never with paint: hollow.
    expect(harriers[0]!.getAttribute('style')).toContain('fill');
    const lead = root.querySelector<SVGGElement>('svg.map [data-cell="1,1"]')!;
    const centre = /translate\(([-\d.]+) ([-\d.]+)\)/.exec(lead.getAttribute('transform')!)!.slice(1).map(Number);
    // It stands inside the lead cell, by its edge.
    expect(Math.hypot(Number(harriers[0]!.dataset.x) - centre[0]!, Number(harriers[0]!.dataset.y) - centre[1]!)).toBeLessThan(8.66);
    expect(root.querySelector('svg.map [data-harried]')).toBeNull();
  });
});
