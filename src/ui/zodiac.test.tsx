import { describe, expect, it } from 'vitest';
import { signal } from '@preact/signals';
import { App, type Inspected } from './App';
import { findAll, textContent } from './vnode.test-helper';
import { cssRules } from './css.test-helper';
import { D } from '../engine/num';
import { apply, initialState, NONE_AWAY, reveal, type Action, type GameState, type Sign } from '../engine/engine';
import { startFocus } from '../engine/focus.test-helper';
import { conquerSanctum } from '../engine/sanctum.test-helper';
import { focusing, inAlbedo, scenario, withHoney } from '../engine/scenario.test-helper';

/** `state` in Albedo, where the signs open (#207), holding `honey`, its reveals applied, as play would have them. */
const holding = (honey: number, state: GameState = initialState()): GameState => reveal({ ...inAlbedo(state), honey: D(honey) });

/** One render of the App on the Zodiac tab, its dispatches collected; the table's sign buttons in order. */
const ui = (state: GameState, inspected = signal<Inspected | null>(null), glance = signal<Inspected | null>(null)) => {
  const sent: Action[] = [];
  const tree = App({ state: signal(state), dispatch: (a) => sent.push(a), now: () => 1234, picked: signal(null), drag: signal(null), inspected, glance, begin: signal(null) });
  const rows = findAll(tree, (n) => n.props['aria-label'] === 'Zodiac');
  const signs = findAll(rows, (n) => n.type === 'button' && n.props['data-sign'] !== undefined);
  const head = findAll(tree, (n) => n.props['aria-label'] === 'Standing settings');
  const sign = (name: string) => signs.find((b) => b.props['data-sign'] === name)!;
  /** Each sign's button element, as the browser keeps it between a press and its click. */
  const elements = new Map<string, { dataset: Record<string, string> }>();
  const element = (name: string) => elements.get(name) ?? elements.set(name, { dataset: {} }).get(name)!;
  const click = (name: string, shiftKey = false) => (sign(name).props.onClick as (e: unknown) => void)({ shiftKey, currentTarget: element(name) });
  const press = (name: string, pointerType: string) => (sign(name).props.onPointerDown as (e: unknown) => void)({ pointerType, currentTarget: element(name) });
  const panel = findAll(tree, (n) => n.props.class === 'inspector')[0];
  const lines = panel ? findAll(panel, (n) => n.type === 'p').map(textContent) : undefined;
  const cell = (k: string) => (findAll(tree, (n) => n.props['data-cell'] === k)[0]!.props.onClick as () => void)();
  return { sent, tree, rows, head, signs, sign, click, press, lines, cell };
};

/** The twelve signs' symbols as the table shows them: each element's cardinal, fixed and mutable sign (#207). */
const SYMBOLS = ['♈', '♌', '♐', '♋', '♏', '♓', '♎', '♒', '♊', '♑', '♉', '♍'];

describe('the signs in the Zodiac tab', () => {
  it('is on the first screen: twelve buttons, before any sign is affordable', () => {
    expect(ui(initialState()).rows).toHaveLength(1);
    expect(ui(initialState()).signs).toHaveLength(12);
  });

  it('shows twelve buttons, each element’s signs together (#207)', () => {
    const { rows, signs } = ui(holding(50));
    expect(rows).toHaveLength(1);
    expect(signs.map((b) => String(b.props.children).slice(0, 1))).toEqual(SYMBOLS);
  });

  it('stays once the honey is spent below every cost', () => {
    const spent = { ...holding(50), honey: D(0) };
    expect(ui(spent).signs).toHaveLength(12);
  });

  it('reads an open sign as its name, level and next cost: ♌ Leo · 3 · 205', () => {
    const { sign } = ui(holding(300, { ...initialState(), zodiac: { Leo: 3 } }));
    expect(sign('Leo').props.children).toBe('♌\uFE0E Leo · 3 · 205 · ±0/s');
    expect(sign('Cancer').props.children).toBe('♋\uFE0E Cancer · 0 · 80 · ±0/s');
  });

  it('draws an open sign it cannot afford as unavailable, and an affordable one not', () => {
    const { sign } = ui(holding(60));
    expect(sign('Leo').props['aria-disabled']).toBeUndefined();
    expect(sign('Cancer').props['aria-disabled']).toBe(true);
  });

  it('shows a sealed sign as its symbol only, labelled with its name', () => {
    const { sign } = ui(holding(50));
    expect(sign('Scorpio').props.children).toBe('♏\uFE0E');
    expect(sign('Scorpio').props['aria-label']).toBe('Scorpio');
    expect(sign('Gemini').props.children).toBe('♊\uFE0E');
  });

  it('keeps each number whole in its cell: a thousands space is joined, so a cost never breaks across two lines', () => {
    const cost = String(ui(holding(50, conquerSanctum('Mercury'))).sign('Gemini').props.children).split(' · ').at(-2)!;
    expect(cost).toBe('2\u2009\u2060000');
  });

  it('opens ♊ and ♍ once ☿ is unsealed, and ♉ and ♎ once ♀ is', () => {
    const mercury = ui(holding(50, conquerSanctum('Mercury')));
    expect(mercury.sign('Gemini').props.children).toBe('♊\uFE0E Gemini · 0 · 2\u2009\u2060000 · ±0/s');
    expect(mercury.sign('Virgo').props.children).toBe('♍\uFE0E Virgo · 0 · 3\u2009\u2060500 · ±0/s');
    expect(mercury.sign('Taurus').props.children).toBe('♉\uFE0E');
    const venus = ui(holding(50, conquerSanctum('Venus')));
    expect(venus.sign('Taurus').props.children).toBe('♉\uFE0E Taurus · 0 · 6\u2009\u2060000 · ±0/s');
    expect(venus.sign('Libra').props.children).toBe('♎\uFE0E Libra · 0 · 9\u2009\u2060000 · ±0/s');
  });

  it('buys a level of an open, affordable sign on a click, sending buySign stamped with the time', () => {
    const u = ui(holding(50));
    u.click('Leo');
    expect(u.sent).toEqual([{ type: 'buySign', sign: 'Leo', max: false, at: 1234 }]);
  });

  it('buys as many levels as honey covers on a shift-click, sending buySign with max stamped with the time', () => {
    const u = ui(holding(300));
    u.click('Leo', true);
    expect(u.sent).toEqual([{ type: 'buySign', sign: 'Leo', max: true, at: 1234 }]);
  });

  it('sends nothing for a shift-click on a sealed or unaffordable sign', () => {
    const u = ui(holding(60));
    u.click('Scorpio', true);
    u.click('Cancer', true);
    expect(u.sent).toEqual([]);
  });

  it('sends nothing for a click on a sealed or unaffordable sign', () => {
    const u = ui(holding(60));
    u.click('Scorpio');
    u.click('Cancer');
    expect(u.sent).toEqual([]);
  });

  it('sends nothing while an honesty report is owed', () => {
    const u = ui(holding(60, { ...initialState(), honesty: { ...NONE_AWAY, awaySeconds: 60 } }));
    u.click('Leo');
    expect(u.sent).toEqual([]);
  });

  it('draws every sign disabled outside tending, so nothing can be bought there', () => {
    const v = ui(startFocus(holding(500), 0));
    expect(v.rows).toHaveLength(1);
    expect(v.signs).toHaveLength(12);
    expect(v.signs.every((b) => b.props['aria-disabled'] === true)).toBe(true);
    v.click('Leo');
    expect(v.sent).toEqual([]);
  });

  it('uses gold and ground only, never an element hue, and dims a sealed sign', () => {
    const rules = cssRules().filter((r) => /\.zodiac\b/.test(r.sel));
    expect(rules.length).toBeGreaterThan(0);
    for (const { sel, body } of rules) {
      const colours = [...body.matchAll(/(?:fill|stroke|color|background|border-color)\s*:\s*([^;]+)/g)].map((m) => m[1]!.trim());
      for (const c of colours) expect(c, sel).toMatch(/^(var\(--(gold|ground)\)|none|transparent|inherit)$/);
      expect(body, sel).not.toMatch(/var\(--(fire|water|air|earth|spirit|qi)\)/);
    }
    const dim = rules.find((r) => r.sel === '.zodiac button.sealed')?.body.match(/opacity\s*:\s*([\d.]+)/)?.[1];
    expect(Number(dim)).toBeLessThan(1);
  });
});

describe('the auto-buy toggle', () => {
  /** A Citrinitas game, ♄ unsealed after a swarm, with the zodiac disclosed. */
  const citrinitas = (state: GameState = initialState()) => holding(50, { ...state, swarms: 1, unsealed: ['Saturn'] });
  const toggle = (state: GameState) => findAll(ui(state).head, (n) => n.props['data-auto-buy'] !== undefined)[0];

  it('stands in the standing settings from Citrinitas, reading Auto-buy · on, pressed', () => {
    const t = toggle(citrinitas())!;
    expect(t.props.children).toBe('Auto-buy · on');
    expect(t.props['aria-pressed']).toBe(true);
  });

  it('reads Auto-buy · off once turned off', () => {
    const t = toggle(citrinitas({ ...initialState(), autoBuy: false }))!;
    expect(t.props.children).toBe('Auto-buy · off');
    expect(t.props['aria-pressed']).toBe(false);
  });

  it('sends setAutoBuy with the opposite setting on a click, stamped with the time', () => {
    for (const on of [true, false]) {
      const u = ui(citrinitas({ ...initialState(), autoBuy: on }));
      (findAll(u.head, (n) => n.props['data-auto-buy'] !== undefined)[0]!.props.onClick as () => void)();
      expect(u.sent).toEqual([{ type: 'setAutoBuy', on: !on, at: 1234 }]);
    }
  });

  it('is absent before Citrinitas', () => {
    expect(toggle(holding(50, { ...initialState(), swarms: 1 }))).toBeUndefined();
  });
});

describe('buying on touch (spec 16)', () => {
  const tap = (u: ReturnType<typeof ui>, name: string) => {
    u.press(name, 'touch');
    u.click(name);
  };

  it('selects on the first tap and buys nothing', () => {
    const inspected = signal<Inspected | null>(null);
    const u = ui(holding(60), inspected);
    tap(u, 'Leo');
    expect(u.sent).toEqual([]);
    expect(inspected.value).toBe('Leo');
  });

  it('buys on a second tap of the sign selected', () => {
    const inspected = signal<Inspected | null>('Leo');
    const u = ui(holding(60), inspected);
    tap(u, 'Leo');
    expect(u.sent).toEqual([{ type: 'buySign', sign: 'Leo', max: false, at: 1234 }]);
  });

  it('selects another sign on a first tap of it, buying nothing', () => {
    const inspected = signal<Inspected | null>('Cancer');
    const u = ui(holding(60), inspected);
    tap(u, 'Leo');
    expect(u.sent).toEqual([]);
    expect(inspected.value).toBe('Leo');
  });

  it('still buys on a mouse click of a sign not selected', () => {
    const u = ui(holding(60));
    u.press('Leo', 'mouse');
    u.click('Leo');
    expect(u.sent).toEqual([{ type: 'buySign', sign: 'Leo', max: false, at: 1234 }]);
  });

  it('keeps a touch press to its own sign: one that never became a tap leaves a keyboard click on another sign buying', () => {
    const u = ui(holding(130));
    // A touch press on ♌ that scrolled the table rather than tapping, then Enter on ♋.
    u.press('Leo', 'touch');
    u.click('Cancer');
    expect(u.sent).toEqual([{ type: 'buySign', sign: 'Cancer', max: false, at: 1234 }]);
  });
});

describe('a sign in the Inspector', () => {
  it('shows a clicked sealed sign as its name, ruler and sealed, and sends nothing', () => {
    const inspected = signal<Inspected | null>(null);
    const s = holding(60);
    ui(s, inspected).click('Scorpio');
    expect(ui(s, inspected).sent).toEqual([]);
    expect(ui(s, inspected).lines).toEqual(['♏\uFE0E Scorpio · ruled by ♂ · sealed']);
  });

  it('shows a clicked open sign’s lines, its readout, gain and modality, then its ruler and element, unaffordable or not', () => {
    const inspected = signal<Inspected | null>(null);
    const s = holding(100, { ...initialState(), zodiac: { Leo: 3 } });
    ui(s, inspected).click('Leo');
    expect(ui(s, inspected).lines).toEqual(['♌\uFE0E Leo · 3 · 205', 'Adds no honey/s on this layout', 'Fixed · 🜂 qi +25% a level, once per route', 'Ruled by ☉ · 🜂 Fire']);
    ui(s, inspected).click('Cancer');
    expect(ui(s, inspected).lines).toEqual(['♋\uFE0E Cancer · 0 · 80', 'Adds no honey/s on this layout', 'Cardinal · each glyph tinting 🜄 adds +10% of its route’s qi a level', 'Ruled by ☽ · 🜄 Water']);
  });

  it('still buys an open, affordable sign it selects, and its lines follow the purchase', () => {
    const inspected = signal<Inspected | null>(null);
    const s = holding(60);
    const u = ui(s, inspected);
    u.click('Leo');
    expect(u.sent).toEqual([{ type: 'buySign', sign: 'Leo', max: false, at: 1234 }]);
    const bought = apply(s, u.sent[0]!);
    expect(ui(bought, inspected).lines).toEqual(['♌\uFE0E Leo · 1 · 80', 'Adds no honey/s on this layout', 'Fixed · 🜂 qi +25% a level, once per route', 'Ruled by ☉ · 🜂 Fire']);
  });

  it.each(['onPointerEnter', 'onFocus'])('previews a sign on %s without buying it, affordable or not', (event) => {
    const inspected = signal<Inspected | null>(null);
    const glance = signal<Inspected | null>(null);
    const s = holding(60);
    for (const name of ['Leo', 'Cancer']) {
      const u = ui(s, inspected, glance);
      (u.sign(name).props[event] as () => void)();
      expect(u.sent).toEqual([]);
      expect(glance.value).toBe(name);
    }
    expect(inspected.value).toBeNull();
    expect(ui(s, inspected, glance).lines?.[0]).toBe('♋\uFE0E Cancer · 0 · 80');
  });

  it.each([['onPointerLeave', 'onPointerEnter'], ['onBlur', 'onFocus']])('ends the preview on %s', (leave, enter) => {
    const glance = signal<Inspected | null>(null);
    const u = ui(holding(60), signal(null), glance);
    (u.sign('Leo').props[enter] as () => void)();
    (u.sign('Leo').props[leave] as () => void)();
    expect(glance.value).toBeNull();
    expect(ui(holding(60), signal(null), glance).lines?.[0]).toMatch(/^Heart · /);
  });

  it('gains Buy · its cost, which buys one level in tending and sends nothing it can’t afford (spec 16)', () => {
    const s = holding(60);
    const buy = (name: Sign, state = s) => {
      const u = ui(state, signal<Inspected | null>(name));
      const button = findAll(u.tree, (n) => n.props.class === 'inspector' || n.props['aria-label'] === 'Inspector')
        .flatMap((panel) => findAll(panel, (n) => n.type === 'button' && textContent(n).startsWith('Buy')))[0];
      return { u, button, press: () => (button!.props.onClick as () => void)() };
    };
    const leo = buy('Leo');
    expect(textContent(leo.button!)).toBe('Buy · 50');
    expect(leo.button!.props['aria-disabled']).toBeUndefined();
    leo.press();
    expect(leo.u.sent).toEqual([{ type: 'buySign', sign: 'Leo', max: false, at: 1234 }]);
    const cancer = buy('Cancer');
    expect(textContent(cancer.button!)).toBe('Buy · 80');
    expect(cancer.button!.props['aria-disabled']).toBe(true);
    cancer.press();
    expect(cancer.u.sent).toEqual([]);
    expect(buy('Scorpio').button).toBeUndefined();
    const focused = buy('Leo', startFocus(s, 0));
    expect(focused.button!.props['aria-disabled']).toBe(true);
    focused.press();
    expect(focused.u.sent).toEqual([]);
  });

  it('draws Buy disabled as the tending panel does, waiting in focus and refused when honey is short (#189)', () => {
    const inspectorBuy = (name: Sign, state: GameState) =>
      findAll(ui(state, signal<Inspected | null>(name)).tree, (n) => n.props.class === 'inspector')
        .flatMap((panel) => findAll(panel, (n) => n.type === 'button' && textContent(n).startsWith('Buy')))[0]!;
    const waiting = inspectorBuy('Leo', scenario(inAlbedo, withHoney(60), focusing()));
    const refused = inspectorBuy('Cancer', scenario(inAlbedo, withHoney(60)));
    // Every rule whose selector list names exactly `sel`, whichever stylesheet holds it.
    const body = (sel: string) =>
      cssRules()
        .filter((r) => !r.media && r.sel.split(',').map((x) => x.trim()).includes(sel))
        .map((r) => r.body)
        .join('\n');
    const opacity = (sel: string) => body(sel).match(/opacity\s*:\s*([\d.]+)/)?.[1];
    for (const button of [waiting, refused]) {
      expect(button.props['aria-disabled']).toBe(true);
      expect(button.props.class).toBe('buy');
    }
    expect(opacity(".inspector button.buy[aria-disabled='true']")).toBe(opacity(".zodiac button[aria-disabled='true']"));
    expect(body(".inspector button.buy[aria-disabled='true']")).toMatch(/cursor\s*:\s*default/);
  });

  it('replaces a selected cell, and is replaced by one', () => {
    const inspected = signal<Inspected | null>({ q: 0, r: 0 });
    const s = holding(60);
    expect(ui(s, inspected).lines?.[0]).toMatch(/^Heart · /);
    ui(s, inspected).click('Scorpio');
    expect(ui(s, inspected).lines).toEqual(['♏\uFE0E Scorpio · ruled by ♂ · sealed']);
    ui(s, inspected).cell('0,0');
    expect(ui(s, inspected).lines?.[0]).toMatch(/^Heart · /);
  });
});
