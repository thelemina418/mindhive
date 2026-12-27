// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { CellMarks } from './CellMarks';
import { clearOf } from './classArt';
import { readMap } from './mapReading';
import { initialState, type GameState } from '../engine/engine';
import { DEMON_SIGILS } from './demonArt';
import { acted } from '../engine/cadence.test-helper';
import { broodOf, trained } from '../engine/ground.test-helper';

/**
 * The strike across edges as the map marks it (`DESIGN.md`,
 * the map; #341, #367): soldiers striking against how many may on an edge
 * that is not full, the shell's demons each by a mark of its own, and no word over any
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
const read = (el: Element | null) => el && [el.textContent, el.getAttribute('data-soldiers'), el.getAttribute('data-places')];

afterEach(() => {
  document.body.innerHTML = '';
});

describe('the strike on the map (#341, #367)', () => {
  it('writes the soldiers striking across an edge against its places, only on an edge struck across and not full', () => {
    // 15 bees, 6 soldiers: 4 fill the edge from 0,1 into 1,1, and 2 of the 4 places of the edge from 1,0.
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
    // 100 bees, 28 of them soldiers: the front's places.
    const root = draw(withBrood(initialState(3), 100, 28));
    expect(root.querySelectorAll('svg.map [data-edge]')).toHaveLength(0);
  });

  it('marks each of the shell’s demons by a mark of its own from the first tending, and writes no word for it', () => {
    const root = draw(initialState(3));
    const demons = [...root.querySelectorAll('svg.map [data-demon]')].map((e) => [e.closest('[data-cell]')!.getAttribute('data-cell'), e.getAttribute('data-demon'), e.textContent]).sort();
    expect(demons).toEqual([
      ['4,0', 'malphas', ''],
      ['5,1', 'bael', ''],
      ['6,-1', 'buer', ''],
    ]);
    // Each its own sigil (#516), every stroke of it: no two drawn alike.
    for (const kind of ['malphas', 'bael', 'buer'] as const) expect([...root.querySelectorAll(`svg.map [data-demon="${kind}"] path`)].map((e) => e.getAttribute('d')), kind).toEqual(DEMON_SIGILS[kind].strokes);
    expect(new Set(Object.values(DEMON_SIGILS).map(({ strokes }) => strokes.join(' '))).size).toBe(10);
  });

  it('moves, shrinks and clears nothing in a cell for the strike: a demon keeps its drawing, faint behind the time in the middle (#552)', () => {
    const c = readMap(initialState(3)).cells.get('4,0')!;
    const marks = (cell: typeof c) => {
      const root = document.createElement('div');
      render(<svg><CellMarks cell={cell} yield={8} heart={null} picked={false} /></svg>, root);
      return root;
    };
    const [still, holding, falling] = [marks(c), marks({ ...c, struck: { hold: 1, rings: 0 } }), marks({ ...c, struck: { hold: 0.5, rings: 2 }, falls: 95 })];
    for (const root of [holding, falling]) {
      expect(root.querySelector('.demon')!.outerHTML).toBe(still.querySelector('.demon')!.outerHTML);
      expect([...root.querySelectorAll('.corner')].map((e) => e.outerHTML)).toEqual([...still.querySelectorAll('.corner')].map((e) => e.outerHTML));
    }
    // Faint only while there is a time to read.
    expect(still.querySelector('.counting') ?? holding.querySelector('.counting')).toBeNull();
    expect(falling.querySelector('.counting .demon')).not.toBeNull();
    expect(holding.querySelectorAll('.ring-mark:not(.lit)')).toHaveLength(3);
    expect(falling.querySelectorAll('.ring-mark.lit')).toHaveLength(2);
    // The rings lie where they do in a bare cell, under a deposit's corners.
    expect(falling.querySelector('.rings')!.compareDocumentPosition(falling.querySelector('.corner')!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const bare = marks({ ...c, demon: null, struck: { hold: 0.5, rings: 2 }, falls: 95 });
    expect(falling.querySelector('.rings')!.outerHTML).toBe(bare.querySelector('.rings')!.outerHTML);
    expect(falling.querySelector('text.falls')!.getAttribute('y')).toBe('0');
    expect(falling.querySelector('text.falls')!.textContent).toBe('95');
    expect(clearOf({ ...c, demon: null }, false)).toBe(clearOf({ ...c, demon: null, struck: { hold: 0.5, rings: 2 }, falls: 95 }, false));
  });
});
