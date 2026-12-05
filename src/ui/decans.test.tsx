/** The decans in the Zodiac tab and a decan in the Inspector (specs 07, 09). */
import { describe, expect, it } from 'vitest';
import { signal } from '@preact/signals';
import { App, type Inspected } from './App';
import { findAll } from './vnode.test-helper';
import { cssRules } from './css.test-helper';
import { D } from '../engine/num';
import { apply, initialState, reveal, type Action, type Content, type Decan, type GameState } from '../engine/engine';
import { startFocus } from '../engine/focus.test-helper';

/** A game in Citrinitas holding `honey`, with `revealed` decans, its Grimoire concepts revealed. */
const citrinitas = (honey: number, revealedDecans: Decan[] = ['Aries I', 'Aries II', 'Aries III'], over: Partial<GameState> = {}): GameState =>
  reveal({ ...initialState(), swarms: 1, unsealed: ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'], honey: D(honey), revealedDecans, ...over });

/** One render of the App on the Zodiac tab, its dispatches collected; the table's decan buttons. */
const ui = (state: GameState, inspected = signal<Inspected | null>(null), glance = signal<Inspected | null>(null)) => {
  const sent: Action[] = [];
  const tree = App({ state: signal(state), dispatch: (a) => sent.push(a), now: () => 1234, picked: signal(null), drag: signal(null), inspected, glance, begin: signal(null) });
  const table = findAll(tree, (n) => n.props['aria-label'] === 'Zodiac');
  const decans = findAll(table, (n) => n.type === 'button' && n.props['data-decan'] !== undefined);
  const decan = (name: string) => decans.find((b) => b.props['data-decan'] === name)!;
  /** Each decan's button element, as the browser keeps it between a press and its click. */
  const elements = new Map<string, { dataset: Record<string, string> }>();
  const element = (name: string) => elements.get(name) ?? elements.set(name, { dataset: {} }).get(name)!;
  const click = (name: string, shiftKey = false) => (decan(name).props.onClick as (e: unknown) => void)({ shiftKey, currentTarget: element(name) });
  const press = (name: string, pointerType: string) => (decan(name).props.onPointerDown as (e: unknown) => void)({ pointerType, currentTarget: element(name) });
  const panel = findAll(tree, (n) => n.props.class === 'inspector')[0];
  const lines = panel ? findAll(panel, (n) => n.type === 'p').map((n) => String(n.props.children)) : undefined;
  return { sent, tree, table, decans, decan, click, press, lines };
};

describe('the decans in the Zodiac tab', () => {
  it('are absent until the first decan is revealed', () => {
    expect(ui(citrinitas(1e9, [])).decans).toHaveLength(0);
  });

  it('show only revealed decans, each in its sign’s row, I to III', () => {
    const { table, decans } = ui(citrinitas(0, ['Cancer I', 'Cancer II', 'Cancer III', 'Aries I', 'Aries II', 'Aries III']));
    expect(decans.map((b) => b.props['data-decan'])).toEqual(['Aries I', 'Aries II', 'Aries III', 'Cancer I', 'Cancer II', 'Cancer III']);
    const rowsWith = findAll(table, (n) => n.type === 'tr' && findAll(n.props.children, (c) => c.props['data-decan'] !== undefined).length > 0);
    expect(rowsWith.map((tr) => tr.props['data-sign'])).toEqual(['Aries', 'Cancer']);
  });

  it('read their ruler and level only, the row naming the sign, the column the decan and the Inspector the cost (spec 16): ☉ 3', () => {
    const { decan } = ui(citrinitas(0, undefined, { decans: { 'Aries II': 3 } }));
    expect(decan('Aries II').props.children).toBe('☉ 3');
  });

  it('buy a level on a click and as many as honey covers on a shift-click, stamped with the time', () => {
    const u = ui(citrinitas(1e9));
    u.click('Aries I');
    u.click('Aries I', true);
    expect(u.sent).toEqual([
      { type: 'buyDecan', decan: 'Aries I', max: false, at: 1234 },
      { type: 'buyDecan', decan: 'Aries I', max: true, at: 1234 },
    ]);
  });

  it('select on a first tap on touch, buying nothing, and buy on a second (spec 16)', () => {
    const inspected = signal<Inspected | null>(null);
    const tap = () => {
      const u = ui(citrinitas(1e9), inspected);
      u.press('Aries I', 'touch');
      u.click('Aries I');
      return u.sent;
    };
    expect(tap()).toEqual([]);
    expect(inspected.value).toBe('Aries I');
    expect(tap()).toEqual([{ type: 'buyDecan', decan: 'Aries I', max: false, at: 1234 }]);
  });

  it('draw an unaffordable decan as unavailable and send nothing for it', () => {
    const u = ui(citrinitas(7e6));
    expect(u.decan('Aries I').props['aria-disabled']).toBeUndefined();
    expect(u.decan('Aries II').props['aria-disabled']).toBe(true);
    u.click('Aries II');
    expect(u.sent).toEqual([]);
  });

  it('are shown in focus, every one disabled: a click selects and never buys', () => {
    const v = ui(startFocus(citrinitas(1e9), 0));
    expect(v.decans.length).toBeGreaterThan(0);
    expect(v.decans.every((d) => d.props['aria-disabled'] === true)).toBe(true);
    v.click(v.decans[0]!.props['data-decan'] as string);
    expect(v.sent).toEqual([]);
  });

  it('use gold and ground only, never an element hue', () => {
    const rules = cssRules().filter((r) => /\.zodiac\b/.test(r.sel));
    expect(rules.length).toBeGreaterThan(0);
    for (const { sel, body } of rules) {
      const colours = [...body.matchAll(/(?:fill|stroke|color|background|border-color)\s*:\s*([^;]+)/g)].map((m) => m[1]!.trim());
      for (const c of colours) expect(c, sel).toMatch(/^(var\(--(gold|ground)\)|none|transparent|inherit)$/);
      expect(body, sel).not.toMatch(/var\(--(fire|water|air|earth|spirit|qi)\)/);
    }
  });
});

describe('a decan in the Inspector', () => {
  const MARS: Content = { kind: 'glyph', planet: 'Mars', variety: 'Ares' };

  it('shows its readout, its effect line and Shape not met', () => {
    const inspected = signal<Inspected | null>(null);
    const s = citrinitas(0, undefined, { decans: { 'Aries II': 3 } });
    ui(s, inspected).click('Aries II');
    expect(ui(s, inspected).lines).toEqual(['♈\uFE0E II · ☉ · 3 · 6.99e7', 'Adds no honey/s on this layout', 'Routes through three ☉ in a triangle: ☉ qi +30% a level', 'Shape not met']);
  });

  it('shows Shape met once its ruler’s glyphs form its shape', () => {
    const inspected = signal<Inspected | null>('Aries I');
    const s = citrinitas(0);
    const line = { '1,0': MARS, '2,0': MARS, '3,0': MARS };
    const met = { ...s, hive: { ...s.hive, contents: { ...s.hive.contents, ...line } } };
    expect(ui(met, inspected).lines).toEqual(['♈\uFE0E I · ♂ · 0 · 6e6', 'Adds no honey/s on this layout', 'Routes through three ♂ in a line: ♂ qi +20% a level', 'Shape met']);
  });

  it.each(['onPointerEnter', 'onFocus'])('previews a decan on %s without buying it', (event) => {
    const inspected = signal<Inspected | null>(null);
    const glance = signal<Inspected | null>(null);
    const u = ui(citrinitas(6e6), inspected, glance);
    (u.decan('Aries I').props[event] as () => void)();
    expect(u.sent).toEqual([]);
    expect(glance.value).toBe('Aries I');
    expect(inspected.value).toBeNull();
  });

  it('gains Buy · its cost, which buys one level (spec 16)', () => {
    const u = ui(citrinitas(7e6), signal<Inspected | null>('Aries I'));
    const buy = findAll(u.tree, (n) => n.type === 'button' && String(n.props.children).startsWith('Buy'));
    expect(buy.map((b) => String(b.props.children))).toEqual(['Buy · 6e6']);
    (buy[0]!.props.onClick as () => void)();
    expect(u.sent).toEqual([{ type: 'buyDecan', decan: 'Aries I', max: false, at: 1234 }]);
  });

  it('follows a purchase', () => {
    const inspected = signal<Inspected | null>(null);
    const s = citrinitas(6e6);
    const u = ui(s, inspected);
    u.click('Aries I');
    expect(ui(apply(s, u.sent[0]!), inspected).lines?.[0]).toBe('♈\uFE0E I · ♂ · 1 · 1.08e7');
  });
});
