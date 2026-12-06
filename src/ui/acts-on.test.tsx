import { describe, expect, it } from 'vitest';
import { signal, type Signal } from '@preact/signals';
import { App } from './App';
import { findAll } from './vnode.test-helper';
import { appProps } from './app.test-helper';
import { keyOf, type GameState, type Hex } from '../engine/engine';
import { edited, inAlbedo, laid, scenario, withPlanetTime } from '../engine/scenario.test-helper';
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

// Spec 19 (#211): hovering a sign highlights what it acts on, by its modality.
describe('hovering a sign', () => {
  const C: Hex = { q: 3, r: 0 };
  const F: Hex = { q: -2, r: 0 };
  /** In Albedo, signs open: Sol on C, its qi tinted 🜁 Air by ☿ Hermes on B, then 🜄 Water by ☽ Luna on A; Sol on F, tinted Air by Hermes on D. */
  const tinted = (): GameState =>
    inAlbedo(scenario(withPlanetTime({ Sun: 20 * 3600, Mercury: 20 * 3600 }), edited((s) => ({ ...s, hive: { ...s.hive, maxRadius: 3 } })), laid({ [keyOf(C)]: 'Sol', [keyOf(B)]: 'Hermes', [keyOf(A)]: 'Luna', [keyOf(F)]: 'Sol', [keyOf(D)]: 'Hermes' })));
  const sign = (view: ReturnType<typeof ui>, name: string) => findAll(view.tree, (n) => n.type === 'button' && n.props['data-sign'] === name)[0]!;
  const over = (name: Readout & { kind: 'sign' }) => ui(tinted(), signal<Readout | null>(name));
  const acts = (view: ReturnType<typeof ui>) => [A, B, C, D, F, HEART].filter((c) => view.cell(c).includes('acts')).map(keyOf);
  /** The cells the routes acted on carry qi along, beside those it acts at. */
  const carries = (view: ReturnType<typeof ui>) => [A, B, C, D, F, HEART].filter((c) => view.cell(c).includes('carries')).map(keyOf);

  it('highlights from the Zodiac table while a mouse is over an open sign, and stops as it leaves', () => {
    const hovered = signal<Readout | null>(null);
    const view = ui(tinted(), hovered);
    view.call(sign(view, 'Leo'), 'onPointerEnter', { pointerType: 'mouse' });
    expect(hovered.value).toEqual({ kind: 'sign', sign: 'Leo' });
    view.call(sign(view, 'Leo'), 'onPointerLeave', { pointerType: 'mouse' });
    expect(hovered.value).toBeNull();
  });

  it('is not hovered by a touch, nor while sealed', () => {
    const hovered = signal<Readout | null>(null);
    const open = ui(tinted(), hovered);
    open.call(sign(open, 'Leo'), 'onPointerEnter', { pointerType: 'touch' });
    expect(hovered.value).toBeNull();
    // In Nigredo every sign is sealed.
    const sealed = ui(hive(), hovered);
    sealed.call(sign(sealed, 'Leo'), 'onPointerEnter', { pointerType: 'mouse' });
    expect(hovered.value).toBeNull();
  });

  it('cardinal: every glyph tinting its element, and the routes through them', () => {
    const air = over({ kind: 'sign', sign: 'Libra' });
    expect(acts(air)).toEqual([B, D].map(keyOf));
    expect(carries(air)).toEqual([A, C, F, HEART].map(keyOf));
    const water = over({ kind: 'sign', sign: 'Cancer' });
    expect(acts(water)).toEqual([keyOf(A)]);
    expect(carries(water)).toEqual([B, C, HEART].map(keyOf));
  });

  it('fixed: the routes carrying its element, acting where each first takes its tint', () => {
    const water = over({ kind: 'sign', sign: 'Scorpio' });
    expect(acts(water)).toEqual([keyOf(A)]);
    expect(carries(water)).toEqual([B, C, HEART].map(keyOf));
    // Each route takes Air at its Hermes, once.
    expect(acts(over({ kind: 'sign', sign: 'Aquarius' }))).toEqual([B, D].map(keyOf));
    // No qi is tinted Fire: Leo acts on nothing, and the map dims all.
    const fire = over({ kind: 'sign', sign: 'Leo' });
    expect(acts(fire)).toEqual([]);
    expect(carries(fire)).toEqual([]);
  });

  it('mutable: the cells where its element’s qi is tinted another', () => {
    // C's Air qi is tinted Water at ☽ Luna on A; F's Air qi never is.
    const air = over({ kind: 'sign', sign: 'Gemini' });
    expect(acts(air)).toEqual([keyOf(A)]);
    expect(carries(air)).toEqual([B, C, HEART].map(keyOf));
    // No Water qi is tinted another.
    expect(acts(over({ kind: 'sign', sign: 'Pisces' }))).toEqual([]);
  });
});
