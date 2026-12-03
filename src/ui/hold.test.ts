import { describe, expect, it } from 'vitest';
import { apply, initialState, keyOf, type Action, type GameState, type Hex } from '../engine/engine';
import { startFocus } from '../engine/focus.test-helper';
import { FIXTURES } from '../fixtures/fixtures';
import { gesture, type Hold } from './hold';

const A: Hex = { q: 1, r: 0 };
const B: Hex = { q: 2, r: 0 };
const C: Hex = { q: 3, r: 0 };
const AT = 1234;

/** A tending hive with `cells` opened and room in the allowance for Sol, Luna and Mercury. */
function opened(...cells: Hex[]): GameState {
  const s = initialState();
  const extra = Object.fromEntries(cells.map((c) => [keyOf(c), { kind: 'open' } as const]));
  return {
    ...s,
    hive: { ...s.hive, maxRadius: 4, cells: { ...s.hive.cells, ...extra }, allowance: { planets: { Sun: 3, Moon: 3, Mercury: 2 }, sigils: { Conduit: 1 } } },
  };
}
const run = (s: GameState, ...actions: Action[]): GameState => actions.reduce(apply, s);
const NONE: Hold = { picked: null, drag: null, inspected: null };
const tending = () => opened(A, B, C);
const focusing = () => startFocus(tending(), 0);
const breather = (): GameState => ({ ...tending(), session: { ...tending().session, mode: 'breather' } });
const solOnA = () => run(tending(), { type: 'place', variety: 'Sol', cell: A, at: 0 });
const solOnALunaOnB = () => run(solOnA(), { type: 'place', variety: 'Luna', cell: B, at: 0 });

describe('the held-glyph gesture', () => {
  it('picks a glyph from the allowance', () => {
    expect(gesture(tending(), NONE, AT).pick('Sol')).toEqual({ ...NONE, picked: { from: 'allowance', variety: 'Sol' }, actions: [] });
  });

  it('puts the glyph down when the same one is picked again', () => {
    const hold = { ...NONE, picked: { from: 'allowance', variety: 'Sol' } } as const;
    expect(gesture(tending(), hold, AT).pick('Sol')).toEqual({ ...NONE, actions: [] });
  });

  it('picks nothing from an allowance with none remaining', () => {
    const s = initialState();
    const full = run(s, { type: 'place', variety: 'Sol', cell: A, at: 0 });
    expect(gesture(full, NONE, AT).pick('Sol')).toEqual({ ...NONE, actions: [] });
    expect(gesture(full, NONE, AT).press({ from: 'allowance', variety: 'Sol' })).toEqual({ ...NONE, actions: [] });
  });

  it('picks a sigil from its allowance, and puts it down picked again', () => {
    const conduit = { from: 'sigils', sigil: 'Conduit' } as const;
    expect(gesture(tending(), NONE, AT).pickSigil('Conduit')).toEqual({ ...NONE, picked: conduit, actions: [] });
    expect(gesture(tending(), { ...NONE, picked: conduit }, AT).pickSigil('Conduit')).toEqual({ ...NONE, actions: [] });
  });

  it('places the held glyph on a free cell, inspecting it', () => {
    const hold = { ...NONE, picked: { from: 'allowance', variety: 'Sol' } } as const;
    expect(gesture(tending(), hold, AT).cell(A)).toEqual({ ...NONE, inspected: A, actions: [{ type: 'place', variety: 'Sol', cell: A, at: AT }] });
  });

  it('swaps a glyph picked up from the hive with the glyph clicked', () => {
    const hold = { ...NONE, picked: { from: 'cell', cell: A } } as const;
    expect(gesture(solOnALunaOnB(), hold, AT).cell(B)).toEqual({ ...NONE, inspected: B, actions: [{ type: 'swap', a: A, b: B, at: AT }] });
  });

  it('only inspects a glyph clicked, picking up nothing', () => {
    expect(gesture(solOnA(), NONE, AT).cell(A)).toEqual({ ...NONE, inspected: A, actions: [] });
  });

  it('puts down a glyph held from a cell when that cell is clicked', () => {
    const hold = { ...NONE, picked: { from: 'cell', cell: A }, inspected: A } as const;
    expect(gesture(solOnA(), hold, AT).cell(A)).toEqual({ ...NONE, inspected: A, actions: [] });
  });

  it('picks up the glyph on a second tap, as a double-click does', () => {
    const inspecting = { ...NONE, inspected: A };
    expect(gesture(solOnA(), inspecting, AT).cell(A, true)).toEqual({ ...NONE, inspected: A, picked: { from: 'cell', cell: A }, actions: [] });
    expect(gesture(solOnA(), NONE, AT).double(A)).toEqual({ ...NONE, picked: { from: 'cell', cell: A }, actions: [] });
  });

  it('a first tap only inspects', () => {
    expect(gesture(solOnA(), NONE, AT).cell(A, true)).toEqual({ ...NONE, inspected: A, actions: [] });
  });

  it('starts a drag on a press, and ends it on any release', () => {
    const pressed = gesture(solOnA(), NONE, AT).press({ from: 'cell', cell: A });
    expect(pressed).toEqual({ ...NONE, drag: { from: 'cell', cell: A }, actions: [] });
    expect(gesture(solOnA(), pressed, AT).release()).toEqual({ ...NONE, actions: [] });
  });

  it('drops a dragged glyph on a cell it can go to, inspecting that cell', () => {
    const hold = { ...NONE, drag: { from: 'cell', cell: A } } as const;
    expect(gesture(solOnA(), hold, AT).drop(C)).toEqual({ ...hold, inspected: C, actions: [{ type: 'move', from: A, to: C, at: AT }] });
  });

  it('swaps a dragged glyph dropped on another glyph', () => {
    const hold = { ...NONE, drag: { from: 'cell', cell: A } } as const;
    expect(gesture(solOnALunaOnB(), hold, AT).drop(B)).toEqual({ ...hold, inspected: B, actions: [{ type: 'swap', a: A, b: B, at: AT }] });
  });

  it('does nothing on a drop where permits refuses', () => {
    const hold = { ...NONE, drag: { from: 'allowance', variety: 'Sol' } } as const;
    // A cell that is not open: the engine does not permit placing there.
    expect(gesture(tending(), hold, AT).drop({ q: 0, r: 0 })).toEqual({ ...hold, actions: [] });
  });

  it('returns a glyph dragged from the hive to the row, dispatching remove', () => {
    const hold = { ...NONE, drag: { from: 'cell', cell: A } } as const;
    expect(gesture(solOnA(), hold, AT).returned()).toEqual({ ...hold, actions: [{ type: 'remove', cell: A, at: AT }] });
  });

  it('returns a glyph picked up from the hive when a planet is picked', () => {
    const hold = { ...NONE, picked: { from: 'cell', cell: A } } as const;
    expect(gesture(solOnA(), hold, AT).pick('Luna')).toEqual({ ...NONE, actions: [{ type: 'remove', cell: A, at: AT }] });
  });

  it('inspects a planet clicked, picking up its one variety', () => {
    expect(gesture(tending(), NONE, AT).planet('Sun')).toEqual({ ...NONE, inspected: 'Sun', picked: { from: 'allowance', variety: 'Sol' }, actions: [] });
  });

  it('does nothing but inspect while placing waits', () => {
    const picked = { ...NONE, picked: { from: 'allowance', variety: 'Sol' } } as const;
    const dragged = { ...NONE, drag: { from: 'cell', cell: A } } as const;
    for (const s of [focusing(), breather(), FIXTURES.bivouac!()]) {
      expect(gesture(s, NONE, AT).pick('Sol')).toEqual({ ...NONE, actions: [] });
      expect(gesture(s, NONE, AT).pickSigil('Conduit')).toEqual({ ...NONE, actions: [] });
      expect(gesture(s, picked, AT).cell(A)).toEqual({ ...picked, inspected: A, actions: [] });
      expect(gesture(s, NONE, AT).planet('Sun')).toEqual({ ...NONE, inspected: 'Sun', actions: [] });
      expect(gesture(s, NONE, AT).double(A)).toEqual({ ...NONE, actions: [] });
      expect(gesture(s, NONE, AT).press({ from: 'cell', cell: A })).toEqual({ ...NONE, actions: [] });
      expect(gesture(s, dragged, AT).drop(C)).toEqual({ ...dragged, actions: [] });
      expect(gesture(s, dragged, AT).returned()).toEqual({ ...dragged, actions: [] });
    }
  });
});
