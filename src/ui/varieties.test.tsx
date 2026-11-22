import { describe, expect, it } from 'vitest';
import { signal } from '@preact/signals';
import { App, type Picked } from './App';
import { inspect } from './Inspector';
import { findAll } from './vnode.test-helper';
import { apply, disclosure, hiveRates, initialState, type Action, type GameState, type Hex } from '../engine/engine';

const HOUR = 3600;
const A: Hex = { q: 1, r: 0 };
const B: Hex = { q: 2, r: 0 };

/** ☿ unsealed at level 3 after `swarms` swarms, edited onto a fresh state. */
const mercury = (swarms: number): GameState => ({ ...initialState(), swarms, unsealed: ['Mercury'], planetTime: { Mercury: 3 * HOUR } });

/** One render of the App in tending, its dispatches collected, with a shared drag signal. */
function ui(state: GameState, drag = signal<Picked | null>(null), sent: Action[] = []) {
  const tree = App({ state: signal(state), dispatch: (a) => sent.push(a), now: () => 1234, picked: signal(null), drag, inspected: signal(null), begin: signal(null) });
  const buttons = findAll(tree, (n) => n.type === 'button').map((n) => String(n.props.children));
  const row = (label: string) => findAll(tree, (n) => n.type === 'button' && String(n.props.children).startsWith(label))[0]!;
  const cell = (k: string) => findAll(tree, (n) => n.props['data-cell'] === k)[0]!;
  const end = () => findAll(tree, (n) => n.type === 'main')[0]!;
  const fire = (n: { props: Record<string, unknown> }, name: string) =>
    (n.props[name] as ((e: unknown) => void) | undefined)?.({ pointerId: 1, currentTarget: { releasePointerCapture() {} } });
  return { buttons, row, cell, end, fire };
}

describe('the drag source with a second variety', () => {
  it('shows one entry per available variety, each counting the shared allowance', () => {
    const readouts = ui(mercury(1)).buttons.filter((b) => b.startsWith('☿'));
    expect(readouts).toEqual(['☿ Hermes · 0 of 4 placed', '☿ Thoth · 0 of 4 placed']);
  });

  it('shows only the first variety in Nigredo', () => {
    expect(ui(mercury(0)).buttons.filter((b) => b.startsWith('☿'))).toEqual(['☿ Hermes · 0 of 4 placed']);
  });

  it('is disclosed per variety', () => {
    expect(disclosure(mercury(1))).toContain('Thoth');
    expect(disclosure(mercury(0))).not.toContain('Thoth');
  });

  it('places the variety dragged from it', () => {
    const drag = signal<Picked | null>(null);
    const sent: Action[] = [];
    const s = mercury(1);
    const a = ui(s, drag, sent);
    a.fire(a.row('☿ Thoth'), 'onPointerDown');
    const b = ui(s, drag, sent);
    b.fire(b.cell('2,0'), 'onPointerUp');
    b.fire(b.end(), 'onPointerUp');
    expect(sent).toEqual([{ type: 'place', variety: 'Thoth', cell: B, at: 1234 }]);
  });
});

describe('the Inspector on Thoth', () => {
  it('names it and gives its one effect line', () => {
    const s = apply(mercury(1), { type: 'place', variety: 'Thoth', cell: A, at: 0 });
    const lines = inspect(A, s, hiveRates(s));
    expect(lines.slice(0, 2)).toEqual(['☿ Thoth · Mercury · tints 🜁', 'Conducts across one empty cell in a straight line']);
  });
});
