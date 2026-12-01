import { describe, expect, it } from 'vitest';
import { signal, type Signal } from '@preact/signals';
import { App, type Picked, type Pointer } from './App';
import { findAll, textContent } from './vnode.test-helper';
import { apply, initialState, keyOf, type Action, type GameState, type Hex, type Variety } from '../engine/engine';
import { startFocus } from '../engine/focus.test-helper';

const A: Hex = { q: 1, r: 0 };
const B: Hex = { q: 2, r: 0 };
const C: Hex = { q: 3, r: 0 };
const FAR: Hex = { q: -3, r: 0 };

function opened(...cells: Hex[]): GameState {
  const s = initialState();
  const extra = Object.fromEntries(cells.map((c) => [keyOf(c), { kind: 'open' } as const]));
  return {
    ...s,
    hive: { ...s.hive, maxRadius: 4, cells: { ...s.hive.cells, ...extra }, allowance: { planets: { Sun: 3, Moon: 3, Mercury: 2, Venus: 2 }, sigils: {} } },
  };
}
const run = (s: GameState, ...actions: Action[]): GameState => actions.reduce(apply, s);
const place = (variety: Variety, cell: Hex): Action => ({ type: 'place', variety, cell, at: 0 });

/** One render of the App, sharing the picked, drag, pointer and hovered signals across renders. */
function ui(state: GameState, ui: { picked?: Signal<Picked | null>; drag?: Signal<Picked | null>; pointer?: Signal<Pointer | null>; hovered?: Signal<Hex | null> } = {}) {
  const tree = App({
    state: signal(state),
    dispatch: () => {},
    now: () => 0,
    picked: ui.picked ?? signal(null),
    drag: ui.drag ?? signal(null),
    inspected: signal(null),
    begin: signal(null),
    pointer: ui.pointer ?? signal(null),
    hovered: ui.hovered ?? signal(null),
  });
  const screen = findAll(tree, (n) => n.props.class === 'screen')[0]!;
  const held = () => findAll(tree, (n) => String(n.props.class ?? '').split(' ').includes('held'))[0];
  const cell = (k: string) => findAll(tree, (n) => n.props['data-cell'] === k)[0]!;
  const path = (cls: string) => findAll(tree, (n) => n.type === 'g' && String(n.props.class ?? '').split(' ').includes(cls)).map((n) => n.props['data-path']);
  const letter = (path: string) => findAll(tree, (n) => n.props['data-strip-path'] === path)[0]!;
  const call = (n: { props: Record<string, unknown> }, name: string, e: unknown = {}) => (n.props[name] as (e: unknown) => void)(e);
  return { tree, screen, held, cell, path, letter, call };
}

describe('the held glyph', () => {
  it('draws a glyph picked up by a click at the pointer, following it as it moves', () => {
    const picked = signal<Picked | null>({ from: 'allowance', variety: 'Sol' });
    const pointer = signal<Pointer | null>(null);
    const first = ui(initialState(), { picked, pointer });
    first.call(first.screen, 'onPointerMove', { clientX: 120, clientY: 80, pointerType: 'mouse' });
    const held = ui(initialState(), { picked, pointer }).held()!;
    expect(textContent(held)).toContain('☉');
    expect(String(held.props.style)).toContain('translate(120px, 80px)');
    first.call(first.screen, 'onPointerMove', { clientX: 300, clientY: 40, pointerType: 'mouse' });
    expect(String(ui(initialState(), { picked, pointer }).held()!.props.style)).toContain('translate(300px, 40px)');
  });

  it('draws a dragged glyph at the pointer as well', () => {
    const s = run(initialState(), place('Sol', A));
    const drag = signal<Picked | null>({ from: 'cell', cell: A });
    const pointer = signal<Pointer | null>({ x: 10, y: 20 });
    expect(textContent(ui(s, { drag, pointer }).held())).toContain('☉');
  });

  it('stays put on touch, with no hover', () => {
    const picked = signal<Picked | null>({ from: 'allowance', variety: 'Sol' });
    const pointer = signal<Pointer | null>(null);
    const hovered = signal<Hex | null>(null);
    const view = ui(initialState(), { picked, pointer, hovered });
    view.call(view.screen, 'onPointerMove', { clientX: 120, clientY: 80, pointerType: 'touch' });
    view.call(view.cell('2,0'), 'onPointerEnter', { pointerType: 'touch' });
    expect(pointer.value).toBeNull();
    expect(hovered.value).toBeNull();
    expect(ui(initialState(), { picked, pointer, hovered }).held()).toBeUndefined();
  });

  it('draws nothing at the pointer with nothing held, or outside tending', () => {
    const pointer = signal<Pointer | null>({ x: 10, y: 20 });
    expect(ui(initialState(), { pointer }).held()).toBeUndefined();
    const picked = signal<Picked | null>({ from: 'allowance', variety: 'Sol' });
    expect(ui(startFocus(initialState(), 0), { picked, pointer }).held()).toBeUndefined();
  });

  it('previews a path it would light over a cell: highlighted on the map, a + on the strip, and the honey change', () => {
    const s = run(initialState(), place('Sol', A));
    const picked = signal<Picked | null>({ from: 'allowance', variety: 'Luna' });
    const pointer = signal<Pointer | null>({ x: 10, y: 20 });
    const hovered = signal<Hex | null>(null);
    const before = ui(s, { picked, pointer, hovered });
    expect(before.path('highlight')).toEqual([]);
    before.call(before.cell('2,0'), 'onPointerEnter', { pointerType: 'mouse' });
    expect(hovered.value).toEqual(B);
    const over = ui(s, { picked, pointer, hovered });
    expect(over.path('highlight')).toEqual(['Samekh']);
    expect(textContent(over.letter('Samekh'))).toBe('ס+');
    expect(textContent(over.held())).toMatch(/[+−±]/);
  });

  it('previews a path it would break, dashed and faint on the map and with a − on the strip', () => {
    const s = run(opened(C, FAR), place('Sol', A), place('Sol', B), place('Luna', C));
    const picked = signal<Picked | null>({ from: 'cell', cell: B });
    const view = ui(s, { picked, pointer: signal({ x: 0, y: 0 }), hovered: signal<Hex | null>(FAR) });
    expect(view.path('broken')).toEqual(['Samekh']);
    expect(textContent(view.letter('Samekh'))).toBe('ס−');
  });

  it('previews nothing over a cell the glyph cannot go to', () => {
    const s = run(initialState(), place('Sol', A));
    const picked = signal<Picked | null>({ from: 'allowance', variety: 'Luna' });
    const view = ui(s, { picked, pointer: signal({ x: 0, y: 0 }), hovered: signal<Hex | null>({ q: 0, r: 0 }) });
    expect(view.path('highlight')).toEqual([]);
    expect(textContent(view.letter('Samekh'))).toBe('ס');
  });

  it('forgets the hovered cell when the pointer leaves the map', () => {
    const hovered = signal<Hex | null>(B);
    const view = ui(initialState(), { hovered });
    view.call(findAll(view.tree, (n) => n.type === 'svg' && n.props.class === 'hive-map')[0]!, 'onPointerLeave');
    expect(hovered.value).toBeNull();
  });

  it('forgets the hovered cell when the pointer leaves it, through a gap between hexes or before a pickup', () => {
    const hovered = signal<Hex | null>(null);
    const view = ui(initialState(), { hovered });
    view.call(view.cell('2,0'), 'onPointerEnter', { pointerType: 'mouse' });
    view.call(view.cell('2,0'), 'onPointerLeave', { pointerType: 'mouse' });
    expect(hovered.value).toBeNull();
  });

  it('stays put on touch after a mouse has moved: the pointer it followed is forgotten', () => {
    const picked = signal<Picked | null>({ from: 'allowance', variety: 'Sol' });
    const pointer = signal<Pointer | null>({ x: 120, y: 80 });
    const hovered = signal<Hex | null>(B);
    const view = ui(initialState(), { picked, pointer, hovered });
    view.call(view.screen, 'onPointerDown', { clientX: 10, clientY: 10, pointerType: 'touch' });
    expect(pointer.value).toBeNull();
    expect(hovered.value).toBeNull();
    expect(ui(initialState(), { picked, pointer, hovered }).held()).toBeUndefined();
  });
});
