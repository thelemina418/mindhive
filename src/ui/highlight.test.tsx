import { describe, expect, it } from 'vitest';
import { signal, type Signal } from '@preact/signals';
import { App, type Inspected, type Picked, type Pointer } from './App';
import { findAll, textContent } from './vnode.test-helper';
import { apply, initialState, keyOf, type Action, type GameState, type Hex, type PathName, type Variety } from '../engine/engine';
import { startFocus } from '../engine/focus.test-helper';

// Spec 13, Paths are drawn on highlight.

const A: Hex = { q: 1, r: 0 };
const B: Hex = { q: 2, r: 0 };
const C: Hex = { q: 3, r: 0 };
const FAR: Hex = { q: -3, r: 0 };
const FAR2: Hex = { q: -4, r: 0 };

/** The opening hive with `cells` opened as well and extra allowance. */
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

/** Samekh (☉ on A, ☽ on B) and, apart from it, Ayin (☉ on FAR, ☿ on FAR2). */
const twoPaths = () => run(opened(FAR, FAR2), place('Sol', A), place('Luna', B), place('Sol', FAR), place('Hermes', FAR2));

interface Signals {
  picked?: Signal<Picked | null>;
  inspected?: Signal<Inspected | null>;
  pointer?: Signal<Pointer | null>;
  hovered?: Signal<Hex | null>;
  hoveredPath?: Signal<PathName | null>;
}

/** One render of the App, sharing its UI signals across renders. */
function ui(state: GameState, sig: Signals = {}) {
  const tree = App({
    state: signal(state),
    dispatch: () => {},
    now: () => 0,
    picked: sig.picked ?? signal(null),
    drag: signal(null),
    inspected: sig.inspected ?? signal(null),
    begin: signal(null),
    pointer: sig.pointer ?? signal(null),
    hovered: sig.hovered ?? signal(null),
    hoveredPath: sig.hoveredPath ?? signal(null),
  });
  const map = findAll(tree, (n) => n.type === 'svg' && n.props.class === 'hive-map')[0]!;
  const classed = (n: { props: Record<string, unknown> }, cls: string) => String(n.props.class ?? '').split(' ').includes(cls);
  /** The paths drawn on the map, each `name` or `name:class` for a class other than `path`. */
  const drawn = () =>
    findAll(map, (n) => n.type === 'g' && classed(n, 'path')).map((n) => n.props['data-path'] as string);
  const drawnAs = (cls: string) => findAll(map, (n) => n.type === 'g' && classed(n, 'path') && classed(n, cls)).map((n) => n.props['data-path'] as string);
  const cell = (k: string) => findAll(map, (n) => n.props['data-cell'] === k)[0]!;
  const letter = (path: string) => findAll(tree, (n) => n.props['data-strip-path'] === path)[0]!;
  const call = (n: { props: Record<string, unknown> }, name: string, e: unknown = {}) => (n.props[name] as (e: unknown) => void)(e);
  return { tree, map, drawn, drawnAs, cell, letter, call, classed };
}

describe('paths on the map', () => {
  it('are not drawn with nothing highlighted, in tending, focus or a breather', () => {
    const s = twoPaths();
    for (const mode of [s, startFocus(s, 0), { ...s, session: { ...s.session, mode: 'breather' } } as GameState]) {
      const view = ui(mode);
      expect(view.drawn()).toEqual([]);
      expect(findAll(view.map, (n) => n.type === 'text' && n.props.class === 'letter')).toEqual([]);
    }
  });
});

describe('a highlighted cell', () => {
  it('draws exactly the paths it is an end of, while a mouse hovers it', () => {
    const hovered = signal<Hex | null>(null);
    const view = ui(twoPaths(), { hovered });
    view.call(view.cell(keyOf(A)), 'onPointerEnter', { pointerType: 'mouse' });
    expect(ui(twoPaths(), { hovered }).drawn()).toEqual(['Samekh']);
    view.call(view.cell(keyOf(FAR2)), 'onPointerEnter', { pointerType: 'mouse' });
    expect(ui(twoPaths(), { hovered }).drawn()).toEqual(['Ayin']);
  });

  it('draws them in the highlight, lines and letter both', () => {
    const view = ui(twoPaths(), { hovered: signal<Hex | null>(A) });
    expect(view.drawnAs('highlight')).toEqual(['Samekh']);
  });

  it('draws a path it links without being an end of it', () => {
    // ☉, ♀, ☽ in one chain: Samekh runs through ♀, which is an end of Nun and Tzaddi.
    const s = run(opened(C), place('Sol', A), place('Aphrodite', B), place('Luna', C));
    expect(ui(s, { hovered: signal<Hex | null>(B) }).drawn().sort()).toEqual(['Nun', 'Samekh', 'Tzaddi']);
    expect(ui(s, { hovered: signal<Hex | null>(A) }).drawn().sort()).toEqual(['Nun', 'Samekh']);
  });

  it('draws exactly its paths while it is inspected, in any mode: a tap on touch', () => {
    for (const s of [twoPaths(), startFocus(twoPaths(), 0)]) {
      expect(ui(s, { inspected: signal<Inspected | null>(FAR) }).drawn()).toEqual(['Ayin']);
    }
  });

  it('draws the paths of both the hovered and the inspected cell, and nothing for an empty cell', () => {
    expect(ui(twoPaths(), { hovered: signal<Hex | null>(A), inspected: signal<Inspected | null>(FAR) }).drawn()).toEqual(['Samekh', 'Ayin']);
    expect(ui(twoPaths(), { hovered: signal<Hex | null>({ q: 0, r: -1 }) }).drawn()).toEqual([]);
  });

  it('takes the highlight to its paths’ letters in the strip, and no other', () => {
    const view = ui(twoPaths(), { hovered: signal<Hex | null>(A) });
    expect(view.classed(view.letter('Samekh'), 'highlight')).toBe(true);
    expect(view.classed(view.letter('Ayin'), 'highlight')).toBe(false);
    expect(view.classed(ui(twoPaths()).letter('Samekh'), 'highlight')).toBe(false);
  });
});

describe('a highlighted strip letter', () => {
  it('draws its path on the map while a mouse hovers it, and stops as it leaves', () => {
    const hoveredPath = signal<PathName | null>(null);
    const view = ui(twoPaths(), { hoveredPath });
    view.call(view.letter('Ayin'), 'onPointerEnter', { pointerType: 'mouse' });
    const over = ui(twoPaths(), { hoveredPath });
    expect(over.drawnAs('highlight')).toEqual(['Ayin']);
    expect(over.classed(over.letter('Ayin'), 'highlight')).toBe(true);
    view.call(view.letter('Ayin'), 'onPointerLeave', { pointerType: 'mouse' });
    expect(ui(twoPaths(), { hoveredPath }).drawn()).toEqual([]);
  });

  it('is not hovered by a touch', () => {
    const hoveredPath = signal<PathName | null>(null);
    const view = ui(twoPaths(), { hoveredPath });
    view.call(view.letter('Ayin'), 'onPointerEnter', { pointerType: 'touch' });
    expect(hoveredPath.value).toBeNull();
  });

  it('draws its path while it is inspected, a click or a tap', () => {
    const inspected = signal<Inspected | null>(null);
    const view = ui(twoPaths(), { inspected });
    view.call(view.letter('Samekh'), 'onClick');
    expect(ui(twoPaths(), { inspected }).drawnAs('highlight')).toEqual(['Samekh']);
  });

  it('draws nothing for a path that is not active', () => {
    expect(ui(twoPaths(), { hoveredPath: signal<PathName | null>('Nun') }).drawn()).toEqual([]);
  });
});

describe('a held glyph’s preview', () => {
  /** Ring 2, beside A, B and D. */
  const E: Hex = { q: 2, r: -1 };
  /** Ring 3, beside B and E. */
  const D: Hex = { q: 3, r: -1 };
  const holding = (held: Picked, over: Hex) => ({ picked: signal<Picked | null>(held), pointer: signal<Pointer | null>({ x: 0, y: 0 }), hovered: signal<Hex | null>(over) });

  it('draws in the highlight every path the placed glyph would be on: newly lit, and already lit through its cell', () => {
    // ☉ A, ☿ B, ☽ D: Samekh runs A–B–D, and as far through E. ♀ on E lights Nun, Tzaddi and Peh, and lies on Samekh.
    const s = run(opened(D, E), place('Sol', A), place('Hermes', B), place('Luna', D));
    const view = ui(s, holding({ from: 'allowance', variety: 'Aphrodite' }, E));
    expect(view.drawnAs('highlight').sort()).toEqual(['Nun', 'Peh', 'Samekh', 'Tzaddi']);
    // Ayin (A–B) and Resh (B–D) do not run through E.
    expect(view.drawn()).not.toContain('Ayin');
    expect(view.drawn()).not.toContain('Resh');
    for (const p of ['Nun', 'Peh', 'Samekh', 'Tzaddi']) expect(view.classed(view.letter(p), 'highlight'), p).toBe(true);
    // The strip keeps its + for a path lit; one already lit takes no mark.
    expect(textContent(view.letter('Nun'))).toBe('נ+');
    expect(textContent(view.letter('Samekh'))).toBe('ס');
  });

  it('draws a path it would strengthen in the highlight', () => {
    const s = run(opened(C), place('Sol', A), place('Luna', B));
    expect(ui(s, holding({ from: 'allowance', variety: 'Sol' }, C)).drawnAs('highlight')).toEqual(['Samekh']);
  });

  it('replaces the inspected cell’s paths while it shows', () => {
    // FAR, inspected, lies on Ayin; the preview over C strengthens only Samekh.
    const s = run(opened(C, FAR, FAR2), place('Sol', A), place('Luna', B), place('Sol', FAR), place('Hermes', FAR2));
    expect(ui(s, { inspected: signal<Inspected | null>(FAR) }).drawn()).toEqual(['Ayin']);
    const view = ui(s, { ...holding({ from: 'allowance', variety: 'Sol' }, C), inspected: signal<Inspected | null>(FAR) });
    expect(view.drawn()).toEqual(['Samekh']);
    expect(view.classed(view.letter('Ayin'), 'highlight')).toBe(false);
  });

  it('draws a path it would break dashed and faint, and no other path', () => {
    const s = run(opened(C, FAR), place('Sol', A), place('Sol', B), place('Luna', C));
    const view = ui(s, holding({ from: 'cell', cell: B }, FAR));
    expect(view.drawnAs('broken')).toEqual(['Samekh']);
    expect(view.drawnAs('highlight')).toEqual([]);
  });
});

describe('the held hex', () => {
  const holding = (over: Hex | null) => ({
    picked: signal<Picked | null>({ from: 'allowance', variety: 'Luna' }),
    pointer: signal<Pointer | null>({ x: 40, y: 50 }),
    hovered: signal<Hex | null>(over),
  });
  const ghost = (view: ReturnType<typeof ui>) => findAll(view.map, (n) => view.classed(n, 'held-ghost'));
  const floating = (view: ReturnType<typeof ui>) => findAll(view.tree, (n) => view.classed(n, 'held-hex'));
  const s = () => run(initialState(), place('Sol', A));

  it('snaps into a cell the glyph may go to, as a ghost placement with its glyph and variety', () => {
    const view = ui(s(), holding(B));
    const [g] = ghost(view);
    expect(g?.props['data-cell']).toBe(keyOf(B));
    expect(textContent(g)).toContain('☽');
    expect(textContent(g)).toContain('Luna');
    expect(floating(view)).toEqual([]);
  });

  it('floats at the pointer over a cell it may not go to, or off the map, a whole hex with its glyph and variety', () => {
    for (const over of [{ q: 0, r: 0 }, A, null]) {
      const view = ui(s(), holding(over));
      expect(ghost(view)).toEqual([]);
      const [hex] = floating(view);
      expect(findAll(hex, (n) => n.type === 'polygon')).toHaveLength(1);
      expect(textContent(hex)).toContain('☽');
      expect(textContent(hex)).toContain('Luna');
    }
  });

  it('keeps the honey change beside it, snapped', () => {
    const view = ui(s(), holding(B));
    const held = findAll(view.tree, (n) => view.classed(n, 'held'))[0]!;
    expect(textContent(held)).toMatch(/[+−±]/);
  });
});
