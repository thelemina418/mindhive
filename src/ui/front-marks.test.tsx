// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { initialState, type GameState } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { broodOf } from '../engine/ground.test-helper';

/**
 * The strike across edges written plainly on the map (spec 02, The tended
 * hive, Seen on the map; #341): each edge's soldiers against how many may,
 * the elites by kind from the first tending, and the harriers.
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
const edge = (root: Element, from: string, to: string) => root.querySelector<SVGTextElement>(`svg.map [data-edge="${from}>${to}"]`);
const read = (el: Element | null) => el && [el.textContent, el.getAttribute('data-soldiers'), el.getAttribute('data-may'), el.classList.contains('striking')];

afterEach(() => {
  document.body.innerHTML = '';
});

describe('the strike on the map (#341)', () => {
  it('writes each front edge’s soldiers striking across it against how many may', () => {
    // A new game: 12 bees, 4 soldiers. They strike 1,1 across its first edge, from 0,1; the other may take 4 more.
    const root = draw(initialState(3));
    expect(read(edge(root, '0,1', '1,1'))).toEqual(['4/4', '4', '4', true]);
    expect(read(edge(root, '1,0', '1,1'))).toEqual(['0/4', '0', '4', false]);
    expect(read(edge(root, '1,-1', '2,-2'))).toEqual(['0/4', '0', '4', false]);
    // A held cell's walls inside the hive carry none.
    expect(edge(root, '0,0', '0,1')).toBeNull();
    expect(root.querySelector('svg.map [data-harried]')).toBeNull();
  });

  it('names each of her elites by kind from the first tending', () => {
    const root = draw(initialState(3));
    const elites = [...root.querySelectorAll('svg.map [data-elite]')].map((e) => [e.getAttribute('data-at'), e.getAttribute('data-elite'), e.textContent]);
    expect(elites).toEqual([
      ['4,0', 'stout', 'stout'],
      ['5,1', 'close', 'close'],
      ['6,-1', 'mending', 'mending'],
    ]);
  });

  it('marks the cell the push points at with its harriers', () => {
    // 100 bees: 4 builders, round(40% × 96) = 38 soldiers; the front's room is 28, so 10 harry 1,1, the lead.
    const root = draw(withBrood(initialState(3), 100));
    const harried = root.querySelector('svg.map [data-harried]')!;
    expect([harried.getAttribute('data-harried'), harried.getAttribute('data-harriers'), harried.textContent]).toEqual(['1,1', '10', 'harried · 10']);
    expect(read(edge(root, '1,0', '1,1'))).toEqual(['4/4', '4', '4', true]);
  });
});
