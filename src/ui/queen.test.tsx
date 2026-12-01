import { describe, expect, it } from 'vitest';
import { signal } from '@preact/signals';
import { App, type Inspected, type PanelTab } from './App';
import { findAll } from './vnode.test-helper';
import { cssRules } from './css.test-helper';
import { D } from '../engine/num';
import { initialState, NONE_AWAY, reveal, TUNING, type Action, type GameState } from '../engine/engine';
import { startFocus } from '../engine/focus.test-helper';

/** A state after the first swarm holding `jelly` royal jelly and the given Queen levels, its reveals applied. */
const swarmed = (jelly: number, queen: GameState['queen'] = {}, state: GameState = initialState()): GameState =>
  reveal({ ...state, swarms: 1, royalJelly: D(jelly), queen });

/** One render of the App, its dispatches collected; the Queen row's buttons by item. */
const ui = (state: GameState, inspected = signal<Inspected | null>(null)) => {
  const sent: Action[] = [];
  const tree = App({ state: signal(state), dispatch: (a) => sent.push(a), now: () => 1234, picked: signal(null), drag: signal(null), inspected, begin: signal(null), tab: signal<PanelTab>('queen') });
  const rows = findAll(tree, (n) => n.props['aria-label'] === 'Queen row');
  const items = findAll(rows, (n) => n.type === 'button');
  const item = (name: string) => items.find((b) => b.props['data-queen'] === name)!;
  const click = (name: string, shiftKey = false) => (item(name).props.onClick as (e: { shiftKey: boolean }) => void)({ shiftKey });
  const panel = findAll(tree, (n) => n.props.class === 'inspector')[0];
  const lines = panel ? findAll(panel, (n) => n.type === 'p').map((n) => String(n.props.children)) : undefined;
  return { sent, rows, items, item, click, lines };
};

const { startingHoney, multiplier, conquest, conduit, kit } = TUNING.queen;

describe('the Queen row', () => {
  it('is absent before the first swarm, however much jelly is held', () => {
    expect(ui(reveal({ ...initialState(), royalJelly: D(100) })).rows).toHaveLength(0);
  });

  it('shows its five items in order once the hive has swarmed', () => {
    const { rows, items } = ui(swarmed(0));
    expect(rows).toHaveLength(1);
    expect(items.map((b) => b.props['data-queen'])).toEqual(['startingHoney', 'multiplier', 'conquest', 'conduit', 'kit']);
  });

  it('reads each item as its name, level and next cost: Starting kit · 2 · 13', () => {
    const { item } = ui(swarmed(0, { kit: 2 }));
    expect(item('kit').props.children).toBe(`Starting kit · 2 · ${Math.ceil(kit.base * kit.growth ** 2)}`);
    expect(item('startingHoney').props.children).toBe(`Starting honey · 0 · ${startingHoney.base}`);
  });

  it('draws a capped item as owned: no cost, and no purchase on a click', () => {
    const u = ui(swarmed(1e6, { kit: kit.cap }));
    expect(u.item('kit').props.children).toBe(`Starting kit · ${kit.cap}`);
    expect(u.item('kit').props.class).toBe('owned');
    u.click('kit');
    u.click('kit', true);
    expect(u.sent).toEqual([]);
  });

  it('draws an item it cannot afford as unavailable and sends nothing for it', () => {
    const u = ui(swarmed(multiplier.base - 1));
    expect(u.item('multiplier').props['aria-disabled']).toBe(true);
    u.click('multiplier');
    expect(u.sent).toEqual([]);
  });

  it('buys one level on a click and as many as jelly covers on a shift-click, stamped with the time', () => {
    const u = ui(swarmed(1000));
    expect(u.item('conduit').props['aria-disabled']).toBeUndefined();
    u.click('conduit');
    u.click('multiplier', true);
    expect(u.sent).toEqual([
      { type: 'buyQueen', item: 'conduit', max: false, at: 1234 },
      { type: 'buyQueen', item: 'multiplier', max: true, at: 1234 },
    ]);
  });

  it('sends nothing while an honesty report is owed', () => {
    const u = ui(swarmed(1000, {}, { ...initialState(), honesty: { ...NONE_AWAY, awaySeconds: 60 } }));
    u.click('conduit');
    expect(u.sent).toEqual([]);
  });

  it('is shown in focus with every item disabled: a click selects and never buys', () => {
    const v = ui(startFocus(swarmed(1000), 0));
    expect(v.rows).toHaveLength(1);
    expect(v.items.every((b) => b.props['aria-disabled'] === true)).toBe(true);
    v.click('startingHoney');
    expect(v.sent).toEqual([]);
  });

  it('uses gold and ground only, never an element hue', () => {
    const rules = cssRules().filter((r) => /\.queen\b/.test(r.sel));
    expect(rules.length).toBeGreaterThan(0);
    for (const { sel, body } of rules) {
      const colours = [...body.matchAll(/(?:fill|stroke|color|background|border-color)\s*:\s*([^;]+)/g)].map((m) => m[1]!.trim());
      for (const c of colours) expect(c, sel).toMatch(/^(var\(--(gold|ground)\)|none|transparent|inherit)$/);
      expect(body, sel).not.toMatch(/var\(--(fire|water|air|earth|spirit|qi)\)/);
    }
  });
});

describe('a Queen item in the Inspector', () => {
  it.each([
    ['startingHoney', { startingHoney: 2 }, `Starting honey · 2 · ${Math.ceil(startingHoney.base * startingHoney.growth ** 2)}`, `each new hive opens with ${4 * startingHoney.honey} honey`],
    ['multiplier', { multiplier: 2 }, `Honey multiplier · 2 · ${Math.ceil(multiplier.base * multiplier.growth ** 2)}`, 'honey at the Heart ×1.5'],
    ['conquest', { conquest: 2 }, `Conquest multiplier · 2 · ${Math.ceil(conquest.base * conquest.growth ** 2)}`, `diverted qi counts ×${1 + 2 * conquest.step} against resistance`],
    ['conduit', { conduit: 1 }, `Conduit · 1 · ${Math.ceil(conduit.base * conduit.growth)}`, '+1 Conduit in every hive'],
    ['kit', { kit: kit.cap }, `Starting kit · ${kit.cap}`, `${kit.cap} ring-1 cells open in each new hive`],
  ] as const)('shows %s’s level, next cost and effect', (item, queen, readout, effect) => {
    const inspected = signal<Inspected | null>(null);
    const s = swarmed(0, queen);
    ui(s, inspected).click(item);
    expect(ui(s, inspected).lines).toEqual([readout, effect]);
  });

  it.each(['onPointerEnter', 'onFocus'])('previews an item on %s without buying it', (event) => {
    const inspected = signal<Inspected | null>(null);
    const u = ui(swarmed(100), inspected);
    (u.item('multiplier').props[event] as () => void)();
    expect(u.sent).toEqual([]);
    expect(inspected.value).toBe('multiplier');
  });
});
