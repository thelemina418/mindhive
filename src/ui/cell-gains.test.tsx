import { describe, expect, it } from 'vitest';
import { signal } from '@preact/signals';
import { App, type Picked, type Pointer } from './App';
import { findAll, textContent } from './vnode.test-helper';
import { appProps } from './app.test-helper';
import { keyOf, type GameState, type Hex } from '../engine/engine';
import { laid, opened, scenario } from '../engine/scenario.test-helper';
import { cellGainsWithin, gainLabel } from './preview';

const A: Hex = { q: 1, r: 0 };
const B: Hex = { q: 2, r: 0 };
/** Across the Heart from A, on the same ring. */
const W: Hex = { q: -1, r: 0 };

/** The map as the App draws it, holding `held`, with the pointer over `hovered` if given. */
function map(state: GameState, held: Picked | null, hovered: Hex | null = null) {
  const tree = App(appProps(state, {
    picked: signal(held),
    pointer: signal<Pointer | null>(hovered ? { x: 0, y: 0 } : null),
    hovered: signal(hovered),
  }));
  const cell = (c: Hex) => findAll(tree, (n) => n.type === 'g' && n.props['data-cell'] === keyOf(c) && String(n.props.class).includes('cell'))[0]!;
  const gain = (c: Hex) => findAll(cell(c), (n) => String(n.props.class ?? '').split(' ').includes('gain-label'))[0];
  const best = (c: Hex) => String(cell(c).props.class).split(' ').includes('best');
  const ghost = findAll(tree, (n) => n.type === 'g' && String(n.props.class).includes('held-ghost'))[0];
  const ghostGain = ghost && findAll(ghost, (n) => String(n.props.class ?? '').split(' ').includes('gain-label'))[0];
  return { label: (c: Hex) => (gain(c) ? textContent(gain(c)) : null), gain, best, ghostLabel: ghostGain ? textContent(ghostGain) : null };
}

describe('holding a glyph previews the honey/s of each free cell (#204)', () => {
  const empty = scenario(opened(W));

  it('labels each free cell with the honey/s placing it there would add in a focus session', () => {
    const view = map(empty, { from: 'allowance', variety: 'Sol' });
    // Sol on A makes 1.2 honey/s and on W 1.125; two rings out on B it finds no route, and adds nothing.
    expect(view.label(A)).toBe('+1.2/s');
    expect(view.label(W)).toBe('+1.1/s');
    expect(view.label(B)).toBe('±0/s');
  });

  it('marks the best cell', () => {
    const view = map(empty, { from: 'allowance', variety: 'Sol' });
    expect([A, W, B].map(view.best)).toEqual([true, false, false]);
  });

  it('previews moving a placed glyph the same way, a loss with a true minus', () => {
    const s = scenario(opened(W), laid({ [keyOf(A)]: 'Sol' }));
    const view = map(s, { from: 'cell', cell: A });
    expect(view.label(B)).toBe('−1.2/s');
    expect(view.gain(B)!.props.class).toContain('loss');
    expect(view.label(W)).toMatch(/^\+0\.\d\/s$/);
    expect([B, W].map(view.best)).toEqual([false, true]);
  });

  it('marks no cell best when none would gain', () => {
    const s = scenario(laid({ [keyOf(A)]: 'Sol' }));
    const view = map(s, { from: 'cell', cell: A });
    expect(view.label(B)).toBe('−1.2/s');
    expect(view.best(B)).toBe(false);
  });

  it('labels nothing with nothing held', () => {
    const view = map(empty, null);
    expect([A, B, W].map(view.label)).toEqual([null, null, null]);
  });

  it('shows the honey/s change of the cell the held glyph is snapped into on its ghost', () => {
    const view = map(empty, { from: 'allowance', variety: 'Sol' }, A);
    expect(view.label(A)).toBeNull();
    expect(view.ghostLabel).toBe('+1.2/s');
    expect(view.label(W)).toBe('+1.1/s');
  });
});

describe('the per-cell preview, routed a frame at a time (#204)', () => {
  const s = scenario(opened(W));
  const held: Picked = { from: 'allowance', variety: 'Sol' };
  const cells = [A, W, B];

  it('routes at least one cell a pass, marking no best until every cell is in', () => {
    // A clock that has always run past the budget: one cell a pass.
    let t = 0;
    const late = () => (t += 100);
    const first = cellGainsWithin(s, held, cells, 8, late);
    expect(first.done).toBe(false);
    expect(first.gains.byCell.size).toBe(1);
    expect(first.gains.best.size).toBe(0);
    expect(cellGainsWithin(s, held, cells, 8, late).gains.byCell.size).toBe(2);
    const last = cellGainsWithin(s, held, cells, 8, late);
    expect(last.done).toBe(true);
    expect([...last.gains.best]).toEqual([keyOf(A)]);
  });

  it('ends where routing every cell at once does', () => {
    const t = 0;
    const once = cellGainsWithin(scenario(opened(W)), held, cells, Infinity, () => t);
    expect(once.done).toBe(true);
    expect([...once.gains.byCell].map(([k, g]) => [k, gainLabel(g)])).toEqual([
      [keyOf(A), '+1.2/s'],
      [keyOf(W), '+1.1/s'],
      [keyOf(B), '±0/s'],
    ]);
  });
});
