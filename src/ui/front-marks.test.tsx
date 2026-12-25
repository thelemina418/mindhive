// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { initialState, type GameState } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { broodOf, trained } from '../engine/ground.test-helper';

/**
 * The strike across edges as the map marks it (`DESIGN.md`,
 * the map; #341, #367): soldiers striking against how many may on an edge
 * that is not full, her demons each by a mark of its own, and no word over any
 * cell.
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

/** `state` with that many bees, so many of them soldiers of its armoury. */
const withBrood = (state: GameState, bees: number, soldiers: number): GameState => trained({ ...state, hive: { ...state.hive, ...broodOf(bees) } }, { soldiers });
const edge = (root: Element, from: string, to: string) => root.querySelector<SVGGElement>(`svg.map [data-edge="${from}>${to}"]`);
const read = (el: Element | null) => el && [el.textContent, el.getAttribute('data-soldiers'), el.getAttribute('data-may')];

afterEach(() => {
  document.body.innerHTML = '';
});

describe('the strike on the map (#341, #367)', () => {
  it('writes the soldiers striking across an edge against how many may, only on an edge struck across and not full', () => {
    // 15 bees, 6 soldiers: 4 fill the edge from 0,1 into 1,1, and 2 of the 4 that may strike across the edge from 1,0.
    const root = draw(withBrood(initialState(3), 15, 6));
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
    // 100 bees, 28 of them soldiers: the front's room.
    const root = draw(withBrood(initialState(3), 100, 28));
    expect(root.querySelectorAll('svg.map [data-edge]')).toHaveLength(0);
  });

  it('marks each of her demons by a mark of its own from the first tending, and writes no word for it', () => {
    const root = draw(initialState(3));
    const demons = [...root.querySelectorAll('svg.map [data-demon]')].map((e) => [e.closest('[data-cell]')!.getAttribute('data-cell'), e.getAttribute('data-demon'), e.textContent]).sort();
    expect(demons).toEqual([
      ['4,0', 'malphas', ''],
      ['5,1', 'bael', ''],
      ['6,-1', 'buer', ''],
    ]);
    // A solid block, two brackets, a cross in a dotted ring: no two drawn alike.
    const drawn = (kind: string) => [...root.querySelectorAll(`svg.map [data-demon="${kind}"] > *`)].map((e) => `${e.tagName}.${e.getAttribute('class') ?? ''}`).join(' ');
    expect(new Set(['malphas', 'bael', 'buer'].map(drawn)).size).toBe(3);
    expect(drawn('malphas')).toBe('polygon.block');
    expect(drawn('buer')).toBe('path.cross circle.dotted');
  });
});
