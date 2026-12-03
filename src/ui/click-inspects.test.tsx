import { describe, expect, it } from 'vitest';
import { signal, type Signal } from '@preact/signals';
import { App, type Inspected, type Picked } from './App';
import { findAll } from './vnode.test-helper';
import { apply, initialState, type Action, type GameState, type Hex } from '../engine/engine';
import { startFocus } from '../engine/focus.test-helper';

// Spec 16, A click inspects a glyph.

const A: Hex = { q: 1, r: 0 };
const withSolOnA = () => apply(initialState(), { type: 'place', variety: 'Sol', cell: A, at: 0 });

/** One render of the App, its UI signals shared across renders, its dispatches collected. */
function ui(state: GameState, picked: Signal<Picked | null>, inspected: Signal<Inspected | null> = signal(null), sent: Action[] = []) {
  const tree = App({ state: signal(state), dispatch: (a) => sent.push(a), now: () => 1234, picked, drag: signal(null), inspected, begin: signal(null) });
  const cell = (k: string) => findAll(tree, (n) => n.props['data-cell'] === k)[0]!;
  const fire = (k: string, event: string, e?: unknown) => (cell(k).props[event] as (e?: unknown) => void)(e);
  return { sent, fire };
}

describe('a click on a glyph inspects it', () => {
  it('shows a clicked glyph in the Inspector and holds nothing', () => {
    const picked = signal<Picked | null>(null);
    const inspected = signal<Inspected | null>(null);
    ui(withSolOnA(), picked, inspected).fire('1,0', 'onClick');
    expect(inspected.value).toEqual(A);
    expect(picked.value).toBeNull();
  });

  it('holds a glyph on a double-click', () => {
    const picked = signal<Picked | null>(null);
    const inspected = signal<Inspected | null>(null);
    // A double-click is two clicks, then the double-click.
    ui(withSolOnA(), picked, inspected).fire('1,0', 'onClick');
    ui(withSolOnA(), picked, inspected).fire('1,0', 'onClick');
    ui(withSolOnA(), picked, inspected).fire('1,0', 'onDblClick');
    expect(picked.value).toEqual({ from: 'cell', cell: A });
  });

  it('holds a glyph on a second tap on touch', () => {
    const picked = signal<Picked | null>(null);
    const inspected = signal<Inspected | null>(null);
    const first = ui(withSolOnA(), picked, inspected);
    first.fire('1,0', 'onPointerDown', { pointerType: 'touch', pointerId: 1, currentTarget: { releasePointerCapture() {} } });
    first.fire('1,0', 'onClick');
    expect(picked.value).toBeNull();
    const second = ui(withSolOnA(), picked, inspected);
    second.fire('1,0', 'onPointerDown', { pointerType: 'touch', pointerId: 1, currentTarget: { releasePointerCapture() {} } });
    second.fire('1,0', 'onClick');
    expect(picked.value).toEqual({ from: 'cell', cell: A });
  });

  it('holds nothing on a second click with a mouse', () => {
    const picked = signal<Picked | null>(null);
    const inspected = signal<Inspected | null>(null);
    for (let i = 0; i < 2; i++) {
      const v = ui(withSolOnA(), picked, inspected);
      v.fire('1,0', 'onPointerDown', { pointerType: 'mouse', pointerId: 1, currentTarget: { releasePointerCapture() {} } });
      v.fire('1,0', 'onClick');
    }
    expect(picked.value).toBeNull();
  });

  it('holds and dispatches nothing on a double-click outside tending', () => {
    const breather: GameState = { ...withSolOnA(), session: { ...withSolOnA().session, mode: 'breather' } };
    for (const s of [startFocus(withSolOnA(), 0), breather]) {
      const picked = signal<Picked | null>(null);
      const sent: Action[] = [];
      ui(s, picked, signal(null), sent).fire('1,0', 'onDblClick');
      expect(picked.value).toBeNull();
      expect(sent).toEqual([]);
    }
  });
});
