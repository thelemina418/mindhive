import { describe, expect, it } from 'vitest';
import { signal, type Signal } from '@preact/signals';
import { App } from './App';
import { findAll } from './vnode.test-helper';
import { appProps } from './app.test-helper';
import { keyOf, type GameState, type Hex } from '../engine/engine';
import { laid, scenario, withPlanetTime } from '../engine/scenario.test-helper';
import { startFocus } from '../engine/focus.test-helper';
import type { Readout } from './highlight';

// Spec 18 (#205): hovering a Dignity or element readout highlights what it acts on; an element level since spec 19 (#206).

const HEART: Hex = { q: 0, r: 0 };
/** Beside the Heart. */
const A: Hex = { q: 1, r: 0 };
/** Beside A, two from the Heart. */
const B: Hex = { q: 2, r: 0 };
/** Apart from A and B, beside the Heart. */
const D: Hex = { q: -1, r: 0 };

/** Enough ☉ time for two Sol; ☉ Sol on B, its qi relayed through ☽ Luna on A to the Heart; a second Sol on D, straight in. */
const hive = (): GameState => scenario(withPlanetTime({ Sun: 20 * 3600 }), laid({ [keyOf(A)]: 'Luna', [keyOf(B)]: 'Sol', [keyOf(D)]: 'Sol' }));

function ui(state: GameState, hoveredReadout: Signal<Readout | null> = signal(null)) {
  const tree = App(appProps(state, { hoveredReadout }));
  const map = findAll(tree, (n) => n.type === 'svg' && String(n.props.class).split(' ')[0] === 'hive-map')[0]!;
  const classes = (n: { props: Record<string, unknown> }) => String(n.props.class ?? '').split(' ');
  const cell = (c: Hex) => classes(findAll(map, (n) => n.props['data-cell'] === keyOf(c))[0]!);
  const dignity = (planet: string) => findAll(tree, (n) => n.props['data-dignity'] === planet)[0]!;
  const element = (name: string) => findAll(tree, (n) => n.type === 'button' && n.props['data-element'] === name)[0]!;
  const call = (n: { props: Record<string, unknown> }, name: string, e: unknown = {}) => (n.props[name] as (e: unknown) => void)(e);
  return { tree, map, classes, cell, dignity, element, call };
}

describe('hovering a Dignity readout', () => {
  it('highlights that planet’s glyphs and the cells of the routes through them, from the planet bar, and stops as it leaves', () => {
    const hovered = signal<Readout | null>(null);
    const view = ui(hive(), hovered);
    expect(view.classes(view.map)).not.toContain('acting');
    view.call(view.dignity('Moon'), 'onPointerEnter', { pointerType: 'mouse' });
    expect(hovered.value).toEqual({ kind: 'dignity', planet: 'Moon' });
    const over = ui(hive(), hovered);
    expect(over.classes(over.map)).toContain('acting');
    // ☽ on A is the glyph; Sol's route from B through A to the Heart carries.
    expect(over.cell(A)).toContain('acts');
    expect(over.cell(B)).toContain('carries');
    expect(over.cell(HEART)).toContain('carries');
    // Sol on D sends its qi past no ☽: it dims with the rest.
    expect(over.cell(D)).not.toContain('acts');
    expect(over.cell(D)).not.toContain('carries');
    view.call(view.dignity('Moon'), 'onPointerLeave', { pointerType: 'mouse' });
    expect(hovered.value).toBeNull();
  });

  it('takes every route through any of the planet’s glyphs', () => {
    const view = ui(hive(), signal<Readout | null>({ kind: 'dignity', planet: 'Sun' }));
    expect(view.cell(B)).toContain('acts');
    expect(view.cell(D)).toContain('acts');
    expect(view.cell(A)).toContain('carries');
    expect(view.cell(HEART)).toContain('carries');
  });

  it('is not hovered by a touch', () => {
    const hovered = signal<Readout | null>(null);
    const view = ui(hive(), hovered);
    view.call(view.dignity('Moon'), 'onPointerEnter', { pointerType: 'touch' });
    expect(hovered.value).toBeNull();
  });

  it('dims the qi of the other routes in focus, and keeps the routes it acts on bright', () => {
    const view = ui(startFocus(hive(), 0), signal<Readout | null>({ kind: 'dignity', planet: 'Moon' }));
    const dots = (within: { props: Record<string, unknown> }) => findAll(within, (n) => n.type === 'circle' && view.classes(n).includes('qi'));
    const dimmed = findAll(view.map, (n) => n.type === 'g' && view.classes(n).includes('dimmed')).flatMap(dots);
    const source = (c: { props: Record<string, unknown> }) => c.props['data-source'];
    expect(new Set(dimmed.map(source))).toEqual(new Set([keyOf(D)]));
    // B's route still runs, undimmed: every route's qi is drawn, and only D's in the dimmed group.
    expect(new Set(dots(view.map).map(source))).toEqual(new Set([keyOf(B), keyOf(D)]));
  });
});

describe('hovering an element level', () => {
  it('highlights the glyphs that tint its qi and the routes arriving with it, from the Zodiac table, and stops as it leaves', () => {
    const hovered = signal<Readout | null>(null);
    const view = ui(hive(), hovered);
    view.call(view.element('Water'), 'onPointerEnter', { pointerType: 'mouse' });
    expect(hovered.value).toEqual({ kind: 'element', element: 'Water' });
    const over = ui(hive(), hovered);
    // ☽ Luna on A tints B's qi Water; that route carries; D's raw qi does not.
    expect(over.cell(A)).toContain('acts');
    expect(over.cell(B)).toContain('carries');
    expect(over.cell(HEART)).toContain('carries');
    expect(over.cell(D)).not.toContain('carries');
    view.call(view.element('Water'), 'onPointerLeave', { pointerType: 'mouse' });
    expect(hovered.value).toBeNull();
  });

  it('takes raw qi’s sources as its glyphs: the routes arriving untinted', () => {
    const view = ui(hive(), signal<Readout | null>({ kind: 'element', element: 'Raw' }));
    expect(view.cell(D)).toContain('acts');
    expect(view.cell(HEART)).toContain('carries');
    expect(view.cell(A)).not.toContain('carries');
    expect(view.cell(B)).not.toContain('acts');
  });

  it('is not hovered by a touch', () => {
    const hovered = signal<Readout | null>(null);
    ui(hive(), hovered).call(ui(hive(), hovered).element('Fire'), 'onPointerEnter', { pointerType: 'touch' });
    expect(hovered.value).toBeNull();
  });
});
