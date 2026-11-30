/** The tending panel's Last session card and tabs, and the focus panel's readouts (09-look-and-feel.md). */
import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal, type Signal } from '@preact/signals';
import type { VNode } from 'preact';
import { App, type PanelTab, type Picked } from './App';
import { findAll } from './vnode.test-helper';
import { cssRules } from './css.test-helper';
import { D } from '../engine/num';
import { advance, advanceTo, apply, initialState, reveal, type Action, type Decan, type GameState } from '../engine/engine';
import { startFocus } from '../engine/focus.test-helper';
import { conquerSanctum } from '../engine/sanctum.test-helper';

type Node = VNode<Record<string, unknown> & { children?: unknown }>;
const hasClass = (name: string) => (n: Node) => String(n.props.class ?? '').split(' ').includes(name);

/** The App over `state` with the panel on `tab`, as a walkable tree and as HTML. */
const ui = (state: GameState, opts: { tab?: Signal<PanelTab>; picked?: Signal<Picked | null>; drag?: Signal<Picked | null>; sent?: Action[] } = {}) => {
  const sent = opts.sent ?? [];
  const tab = opts.tab ?? signal<PanelTab>('glyphs');
  const props = { state: signal(state), dispatch: (a: Action) => sent.push(a), now: () => 1234, picked: opts.picked ?? signal(null), drag: opts.drag ?? signal(null), inspected: signal(null), begin: signal(null), tab };
  const tree = App(props);
  const all = (match: (n: Node) => boolean) => findAll(tree, match);
  const tabs = () => all((n) => n.props.role === 'tab');
  const tabNames = () => tabs().map((n) => n.props.children);
  const buttons = (within: unknown) => findAll(within, (n) => n.type === 'button').map((n) => n.props.children);
  return { sent, tab, tree, all, tabs, tabNames, buttons, html: () => render(<App {...props} />) };
};

/** A first session of one minute, ended: back in tending, its summary standing. */
const played = () => apply(advance(startFocus(initialState(), 0), 60, 'focus'), { type: 'endFocus', at: 60_000 });
/** Honey enough to disclose the zodiac. */
const zodiac = (state: GameState = initialState()) => reveal({ ...state, honey: D(60) });
/** A Citrinitas game with `revealed` decans, every planet but the Moon's neighbours unsealed. */
const citrinitas = (honey: number, revealedDecans: Decan[] = ['Aries I', 'Aries II', 'Aries III']) =>
  reveal({ ...initialState(), swarms: 1, unsealed: ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'], honey: D(honey), revealedDecans });
/** Sol on A, 50 visible minutes of focus, dismissed: a 10-minute breather banked, then 19 s into it. */
const breathing = () => {
  let s = apply(initialState(), { type: 'place', variety: 'Sol', cell: { q: 1, r: 0 }, at: 0 });
  s = advanceTo(advanceTo(startFocus(s, 0, 50), 0), 3_000_000);
  s = apply(s, { type: 'dismiss', at: 3_000_000 });
  return advanceTo(apply(s, { type: 'takeBreather', at: 3_000_000 }), 3_019_000);
};

describe('the Last session card', () => {
  it('is absent before the first session', () => {
    expect(ui(initialState()).all(hasClass('last-session'))).toHaveLength(0);
  });

  it('heads the tending panel once a session has ended, labelled Last session, holding its summary', () => {
    const v = ui(played());
    const panel = render(v.all(hasClass("tending-panel"))[0]!);
    expect(panel.indexOf('class="card last-session"')).toBeGreaterThan(-1);
    expect(panel.indexOf('class="card last-session"')).toBeLessThan(panel.indexOf('class="allowance'));
    const card = render(v.all(hasClass('last-session'))[0]!);
    expect(card).toContain('Last session');
    expect(card).toMatch(/honey · ☉ \+1 min/);
  });

  it('holds a breather’s result once one has run out', () => {
    const done = advanceTo(breathing(), 3_700_000);
    expect(render(ui(done).all(hasClass('last-session'))[0]!)).toContain('Breather complete ·');
  });

  it('is gone once the next session starts', () => {
    expect(ui(startFocus(played(), 120_000)).all(hasClass('last-session'))).toHaveLength(0);
  });
});

describe('the tending panel’s tabs', () => {
  it('shows no tab strip while Glyphs is the only tab', () => {
    expect(ui(initialState()).tabs()).toHaveLength(0);
  });

  it('adds each tab as the game discloses it: Zodiac, then Queen and Planets', () => {
    expect(ui(zodiac()).tabNames()).toEqual(['Glyphs', 'Zodiac']);
    expect(ui(citrinitas(1e9)).tabNames()).toEqual(['Glyphs', 'Zodiac', 'Queen', 'Planets']);
  });

  it('opens on Glyphs, the open tab selected, and shows only its contents', () => {
    const v = ui(zodiac());
    expect(v.tabs().map((t) => t.props['aria-selected'])).toEqual([true, false]);
    expect(v.all(hasClass('allowance'))).toHaveLength(1);
    expect(v.all((n) => n.props['aria-label'] === 'Zodiac')).toHaveLength(0);
  });

  it('opens a tab on a click, in place of the one open', () => {
    const tab = signal<PanelTab>('glyphs');
    (ui(zodiac(), { tab }).tabs()[1]!.props.onClick as () => void)();
    expect(tab.value).toBe('zodiac');
    const v = ui(zodiac(), { tab });
    expect(v.tabs().map((t) => t.props['aria-selected'])).toEqual([false, true]);
    expect(v.all(hasClass('allowance'))).toHaveLength(0);
    expect(v.all((n) => n.props['aria-label'] === 'Zodiac')).toHaveLength(1);
  });

  it('falls back to Glyphs when the tab chosen is not disclosed', () => {
    const v = ui(initialState(), { tab: signal<PanelTab>('queen') });
    expect(v.all(hasClass('allowance'))).toHaveLength(1);
  });

  it('shows the Queen row and the planet rows on their tabs', () => {
    expect(ui(citrinitas(0), { tab: signal<PanelTab>('queen') }).all((n) => n.props['aria-label'] === 'Queen row')).toHaveLength(1);
    expect(ui(citrinitas(0), { tab: signal<PanelTab>('planets') }).all((n) => n.props['aria-label'] === 'Planets')).toHaveLength(1);
  });

  it('scrolls the tab strip sideways rather than wrapping it', () => {
    const strip = cssRules().find((r) => r.sel === '.tabs')!.body;
    expect(strip).toMatch(/overflow-x:\s*auto/);
    expect(strip).toMatch(/flex-wrap:\s*nowrap/);
  });

  it('names its tabs in small caps', () => {
    const rules = cssRules().filter((r) => r.sel.split(',').map((s) => s.trim()).includes('.tabs button'));
    expect(rules.some((r) => /font-variant(-caps)?:\s*small-caps/.test(r.body))).toBe(true);
  });
});

describe('the Glyphs tab', () => {
  const withSolOnA = () => apply(initialState(), { type: 'place', variety: 'Sol', cell: { q: 1, r: 0 }, at: 0 });
  const mercury = () => apply(conquerSanctum('Mercury'), { type: 'dismiss', at: 0 });
  const groups = (v: ReturnType<typeof ui>) => v.all((n) => n.type === 'ul' && hasClass('tiles')(n));

  it('reads each tile as glyph, variety and how many are left: ☉ Sol · 1 left', () => {
    expect(ui(initialState()).buttons(ui(initialState()).all(hasClass('allowance')))).toEqual(['☉ Sol · 1 left', '☽ Luna · 1 left']);
  });

  it('groups the tiles by planet, the sigils in a row of their own', () => {
    const v = ui(mercury());
    expect(groups(v).map((g) => g.props['data-planet'] ?? 'sigils')).toEqual(['Sun', 'Moon', 'Mercury', 'sigils']);
    expect(v.buttons(groups(v).at(-1))).toEqual(['◇ Conduit · 1 left']);
  });

  it('mutes a fully placed variety’s tile but keeps it in place', () => {
    const v = ui(withSolOnA());
    const tiles = v.all((n) => n.type === 'button' && String(n.props.children).includes(' left'));
    expect(tiles.map((t) => t.props.children)).toEqual(['☉ Sol · 0 left', '☽ Luna · 1 left']);
    expect(tiles.map((t) => hasClass('spent')(t))).toEqual([true, false]);
    expect(cssRules().find((r) => r.sel === '.allowance button.spent')?.body).toMatch(/opacity:\s*0?\.\d+/);
  });

  it('takes a glyph dragged from the hive back when it is dropped anywhere on the tab', () => {
    const drag = signal<Picked | null>({ from: 'cell', cell: { q: 1, r: 0 } });
    const sent: Action[] = [];
    const tab = ui(withSolOnA(), { drag, sent }).all(hasClass('allowance'))[0]!;
    (tab.props.onPointerUp as () => void)();
    expect(sent).toEqual([{ type: 'remove', cell: { q: 1, r: 0 }, at: 1234 }]);
  });

  it('takes nothing back from a drag that began on the tab', () => {
    const drag = signal<Picked | null>({ from: 'allowance', variety: 'Luna' });
    const sent: Action[] = [];
    (ui(withSolOnA(), { drag, sent }).all(hasClass('allowance'))[0]!.props.onPointerUp as () => void)();
    expect(sent).toEqual([]);
  });
});

describe('the Zodiac tab', () => {
  const open = (state: GameState) => ui(state, { tab: signal<PanelTab>('zodiac') });
  const table = (v: ReturnType<typeof ui>) => v.all((n) => n.type === 'table' && n.props['aria-label'] === 'Zodiac');
  const rows = (v: ReturnType<typeof ui>) => findAll(table(v), (n) => n.type === 'tr' && n.props['data-sign'] !== undefined);

  it('is one table of twelve rows, one per sign in zodiac order', () => {
    const v = open(zodiac());
    expect(table(v)).toHaveLength(1);
    expect(rows(v).map((r) => r.props['data-sign'])).toEqual(['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces']);
  });

  it('has no decan cells before the first decan is revealed', () => {
    expect(findAll(table(open(citrinitas(1e9, []))), (n) => n.type === 'td')).toHaveLength(0);
  });

  it('gives each row three decan cells, I to III, once decans are disclosed: ruler, level and cost', () => {
    const v = open(citrinitas(1e9));
    for (const row of rows(v)) expect(findAll(row, (n) => n.type === 'td')).toHaveLength(3);
    expect(findAll(table(v), (n) => n.type === 'th' && n.props.scope === 'col').map((n) => n.props.children)).toEqual(['I', 'II', 'III']);
    const aries = rows(v)[0]!;
    expect(findAll(aries, (n) => n.type === 'button' && n.props['data-decan'] !== undefined).map((b) => b.props.children)).toEqual(['♂ · 0 · 6e6', '☉ · 0 · 1.2e7', '♀ · 0 · 2.4e7']);
  });

  it('leaves an unrevealed decan’s cell empty, so the columns hold', () => {
    const leo = rows(open(citrinitas(1e9))).find((r) => r.props['data-sign'] === 'Leo')!;
    expect(findAll(leo, (n) => n.type === 'button' && n.props['data-decan'] !== undefined)).toHaveLength(0);
    expect(findAll(leo, (n) => n.type === 'td')).toHaveLength(3);
  });

  it('puts Auto-buy in the tab’s header, outside the table', () => {
    const v = open(reveal({ ...initialState(), honey: D(60), swarms: 1, unsealed: ['Saturn'] }));
    const head = v.all(hasClass('tab-head'));
    expect(head).toHaveLength(1);
    expect(v.buttons(head)).toEqual(['Auto-buy · on']);
    expect(findAll(table(v), (n) => n.props['data-auto-buy'] !== undefined)).toHaveLength(0);
  });

  it('draws a cell it can afford in a full stroke and one it can’t muted', () => {
    const body = (sel: string) => cssRules().find((r) => r.sel.split(',').map((x) => x.trim()).includes(sel))?.body ?? '';
    expect(body('.zodiac button')).toMatch(/border:\s*1px solid var\(--gold\)/);
    expect(Number(body(".zodiac button[aria-disabled='true']").match(/opacity\s*:\s*([\d.]+)/)?.[1])).toBeLessThan(1);
  });
});

describe('the focus readouts', () => {
  it('stand beneath the calm line in a breather', () => {
    const v = ui(breathing());
    const side = render(v.all(hasClass('breather'))[0]!);
    expect(side.indexOf('Step away. The hive is working.')).toBeGreaterThan(-1);
    expect(side.indexOf('Step away. The hive is working.')).toBeLessThan(side.indexOf('Ready to tend ·'));
  });

  it('only read in focus: nothing in the focus panel can be acted on', () => {
    const focus = ui(startFocus(zodiac(), 0)).all(hasClass('focus-panel'));
    expect(focus).toHaveLength(1);
    expect(findAll(focus, (n) => n.type === 'button')).toHaveLength(0);
  });
});
