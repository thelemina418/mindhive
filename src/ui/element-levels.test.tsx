/** The element levels in the Zodiac table (spec 19, #206): the zodiac's first layer, above the signs. */
import { describe, expect, it } from 'vitest';
import { signal } from '@preact/signals';
import { App, type Inspected } from './App';
import { findAll, textContent } from './vnode.test-helper';
import { apply, type Action, type GameState, type Hex } from '../engine/engine';
import { acted, focusing, scenario, withHoney } from '../engine/scenario.test-helper';
import { aside } from '../engine/target.test-helper';

const ui = (state: GameState, inspected = signal<Inspected | null>(null)) => {
  const sent: Action[] = [];
  const tree = App({ state: signal(state), dispatch: (a) => sent.push(a), now: () => 1234, picked: signal(null), drag: signal(null), inspected, glance: signal(null), begin: signal(null) });
  const tab = findAll(tree, (n) => n.props.class === 'zodiac-tab')[0]!;
  const buttons = findAll(tab, (n) => n.type === 'button');
  const levels = buttons.filter((b) => b.props['data-element'] !== undefined);
  const level = (name: string) => levels.find((b) => b.props['data-element'] === name)!;
  const click = (name: string, shiftKey = false) => (level(name).props.onClick as (e: unknown) => void)({ shiftKey, currentTarget: { dataset: {} } });
  const panel = findAll(tree, (n) => n.props.class === 'inspector')[0];
  const lines = panel ? findAll(panel, (n) => n.type === 'p').map(textContent) : [];
  return { sent, buttons, levels, level, click, lines, panel: panel! };
};

const A: Hex = { q: 1, r: 0 };
const B: Hex = { q: 2, r: 0 };
/** Sol on B behind Luna on A: 1.008 Water qi/s reaches the Heart. */
const water = (s: GameState): GameState => aside([{ type: 'place', variety: 'Sol', cell: B, at: 0 } as const, { type: 'place', variety: 'Luna', cell: A, at: 0 } as const].reduce(apply, s));

describe('the element levels in the Zodiac table', () => {
  it('stand first, before the twelve signs: 🜂 🜄 🜁 🜃 and raw qi, each its symbol (raw qi its word) and the honey/s a level adds, named in full with its level and next cost', () => {
    const { buttons, levels } = ui(scenario(water));
    expect(buttons.slice(0, 5)).toEqual(levels);
    // 1.008 Water qi/s reaches the Heart: a level of 🜄 adds 25% of it, 0.252.
    expect(levels.map((b) => textContent(b))).toEqual(['🜂 ±0/s', '🜄 +0.2/s', '🜁 ±0/s', '🜃 ±0/s', 'Raw ±0/s']);
    expect(levels.map((b) => b.props['aria-label'])).toEqual(['🜂 Fire · 0 · 80 · ±0/s', '🜄 Water · 0 · 80 · +0.2/s', '🜁 Air · 0 · 2\u2009000 · ±0/s', '🜃 Earth · 0 · 3\u2009500 · ±0/s', 'Raw qi · 0 · 50 · ±0/s']);
  });

  it('draw each element’s symbol in its own hue and raw qi in gold, as a word', () => {
    const { level } = ui(scenario());
    const hued = findAll(level('Water'), (n) => typeof n.props.class === 'string' && n.props.class.startsWith('element '));
    expect(hued.map((n) => n.props.class)).toEqual(['element water']);
    expect(findAll(level('Raw'), (n) => typeof n.props.class === 'string' && n.props.class.startsWith('element '))).toEqual([]);
  });

  it('name a bought level and its next cost for a screen reader', () => {
    const s = scenario(withHoney(1000), acted({ type: 'buyElement', element: 'Fire', max: false, at: 0 }));
    expect(ui(s).level('Fire').props['aria-label']).toBe('🜂 Fire · 1 · 128 · ±0/s');
  });

  it('buy a level on a click and as many as honey covers on a shift-click, stamped with the time', () => {
    const view = ui(scenario(withHoney(200)));
    view.click('Raw');
    view.click('Fire', true);
    expect(view.sent).toEqual([
      { type: 'buyElement', element: 'Raw', max: false, at: 1234 },
      { type: 'buyElement', element: 'Fire', max: true, at: 1234 },
    ]);
  });

  it('draw one the honey can’t cover as unavailable, and send nothing for it', () => {
    const view = ui(scenario(withHoney(60)));
    expect(view.level('Raw').props['aria-disabled']).toBeUndefined();
    expect(view.level('Fire').props['aria-disabled']).toBe(true);
    view.click('Fire');
    expect(view.sent).toEqual([]);
  });

  it('in a focus session are drawn disabled, the levels the honey buys now named after the price, as a decan’s are not in its cell', () => {
    const s = { ...scenario(focusing()), honey: scenario(withHoney(130)).honey };
    const { level } = ui(s);
    expect(level('Raw').props['aria-disabled']).toBe(true);
    expect(textContent(level('Raw'))).toBe('Raw ±0/s');
    expect(level('Raw').props['aria-label']).toBe('Raw qi · 0 · 50 · ×2 · ±0/s');
  });
});

describe('an element level in the Inspector', () => {
  it('reads its readout, the honey/s a level adds, what a level adds, what that qi is worth now and the honey/s it makes', () => {
    const s = scenario(water, withHoney(80), acted({ type: 'buyElement', element: 'Water', max: false, at: 0 }));
    expect(ui(s, signal<Inspected | null>('Water')).lines).toEqual(['🜄 Water · 1 · 128', '+0.2 honey/s in focus on this layout', 'Each level +25% to what 🜄 Water qi makes at the Heart', '🜄 qi ×1.25 · 1 route · 1.2 honey/s']);
  });

  it('says raw qi rises on the slower curve, and reads no route when none arrives raw', () => {
    expect(ui(scenario(water), signal<Inspected | null>('Raw')).lines).toEqual(['Raw qi · 0 · 50', 'Adds no honey/s on this layout', 'Each level +10% to what raw qi makes at the Heart, the slower curve', 'Raw qi ×1 · no route']);
  });

  it('has Buy · its cost, which buys one level', () => {
    const view = ui(scenario(withHoney(100)), signal<Inspected | null>('Fire'));
    const buy = findAll(view.panel, (n) => n.type === 'button' && n.props.class === 'buy')[0]!;
    expect(textContent(buy)).toBe('Buy · 80');
    (buy.props.onClick as () => void)();
    expect(view.sent).toEqual([{ type: 'buyElement', element: 'Fire', max: false, at: 1234 }]);
  });
});
