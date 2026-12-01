/** The report banner over the map, the tending panel's tabs, and the focus panel's readouts (09-look-and-feel.md). */
import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal, type Signal } from '@preact/signals';
import type { VNode } from 'preact';
import { App, type PanelTab, type Picked } from './App';
import { findAll } from './vnode.test-helper';
import { cssRules } from './css.test-helper';
import { D } from '../engine/num';
import { advance, advanceTo, apply, initialState, reveal, type Action, type Decan, type GameState } from '../engine/engine';
import { hiddenFocus, startFocus } from '../engine/focus.test-helper';

type Node = VNode<Record<string, unknown> & { children?: unknown }>;
const hasClass = (name: string) => (n: Node) => String(n.props.class ?? '').split(' ').includes(name);

/** The App over `state` with the panel on `tab`, as a walkable tree and as HTML. */
const ui = (state: GameState, opts: { tab?: Signal<PanelTab>; picked?: Signal<Picked | null>; drag?: Signal<Picked | null>; sent?: Action[] } = {}) => {
  const sent = opts.sent ?? [];
  const tab = opts.tab ?? signal<PanelTab>('zodiac');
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
  s = apply(apply(s, { type: 'endFocus', at: 3_000_000 }), { type: 'dismiss', at: 3_000_000 });
  return advanceTo(apply(s, { type: 'takeBreather', at: 3_000_000 }), 3_019_000);
};

describe('the report banner', () => {
  const banner = (v: ReturnType<typeof ui>) => v.all(hasClass('report-banner'));

  it('is absent before the first session', () => {
    expect(banner(ui(initialState()))).toHaveLength(0);
  });

  it('shows across the top of the map once a session has ended, holding its summary, and not in the column', () => {
    const v = ui(played());
    expect(banner(v)).toHaveLength(1);
    const map = render(v.all(hasClass('map'))[0]!);
    expect(map).toContain('class="report-banner"');
    expect(map).toMatch(/honey · ☉ \+1 min/);
    expect(render(v.all(hasClass('side'))[0]!)).not.toMatch(/honey · ☉ \+1 min/);
  });

  it('holds a breather’s result once one has run out', () => {
    const done = advanceTo(breathing(), 3_700_000);
    expect(render(banner(ui(done))[0]!)).toContain('Breather complete ·');
  });

  it('waits on the honesty question, and shows once it is answered', () => {
    const owed = apply(hiddenFocus(initialState(), 0), { type: 'endFocus', at: 2_000_000 });
    expect(owed.honesty).not.toBeNull();
    expect(banner(ui(owed))).toHaveLength(0);
    expect(banner(ui(apply(owed, { type: 'answerHonesty', working: true, at: 2_000_000 })))).toHaveLength(1);
  });

  it('goes on ×: it sends dismiss, and is gone once dismissed', () => {
    const v = ui(played());
    const close = findAll(banner(v), (n) => n.type === 'button' && n.props['aria-label'] === 'Dismiss');
    expect(close.map((b) => b.props.children)).toEqual(['×']);
    (close[0]!.props.onClick as () => void)();
    expect(v.sent).toEqual([{ type: 'dismiss', at: 1234 }]);
    expect(banner(ui(apply(played(), v.sent[0]!)))).toHaveLength(0);
  });

  it('goes on beginning a focus session or a breather', () => {
    expect(banner(ui(startFocus(played(), 120_000)))).toHaveLength(0);
    expect(banner(ui(breathing()))).toHaveLength(0);
  });

  it('has no timer: it still stands an hour on', () => {
    expect(banner(ui(advanceTo(played(), 3_660_000)))).toHaveLength(1);
  });
});

describe('the tending panel’s tabs', () => {
  const swarmed = () => reveal({ ...initialState(), swarms: 1 });

  it('shows no tab strip while the Zodiac is the only tab', () => {
    expect(ui(zodiac()).tabs()).toHaveLength(0);
  });

  it('adds the Queen row’s tab as the game discloses it', () => {
    expect(ui(swarmed()).tabNames()).toEqual(['Zodiac', 'Queen']);
    expect(ui(citrinitas(1e9)).tabNames()).toEqual(['Zodiac', 'Queen']);
  });

  it('opens a tab on a click, in place of the one open', () => {
    const tab = signal<PanelTab>('zodiac');
    (ui(swarmed(), { tab }).tabs()[1]!.props.onClick as () => void)();
    expect(tab.value).toBe('queen');
    const v = ui(swarmed(), { tab });
    expect(v.tabs().map((t) => t.props['aria-selected'])).toEqual([false, true]);
    expect(v.all((n) => n.props['aria-label'] === 'Zodiac')).toHaveLength(0);
    expect(v.all((n) => n.props['aria-label'] === 'Queen row')).toHaveLength(1);
  });

  it('falls back to the Zodiac when the tab chosen is not disclosed', () => {
    const v = ui(initialState(), { tab: signal<PanelTab>('queen') });
    expect(v.all((n) => n.props['aria-label'] === 'Zodiac')).toHaveLength(1);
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

  it('leaves Auto-buy to the standing settings, outside the table', () => {
    const v = open(reveal({ ...initialState(), honey: D(60), swarms: 1, unsealed: ['Saturn'] }));
    expect(v.all(hasClass('tab-head'))).toHaveLength(0);
    expect(v.buttons(v.all((n) => n.props['aria-label'] === 'Standing settings'))).toEqual(['Auto-buy · on']);
    expect(findAll(table(v), (n) => n.props['data-auto-buy'] !== undefined)).toHaveLength(0);
  });

  it('draws a cell it can afford in a full stroke and one it can’t muted', () => {
    // Every rule naming the selector, whichever stylesheet holds it.
    const body = (sel: string) =>
      cssRules()
        .filter((r) => r.sel.split(',').map((x) => x.trim()).includes(sel))
        .map((r) => r.body)
        .join('\n');
    expect(body('.zodiac button')).toMatch(/border:\s*1px solid var\(--gold\)/);
    expect(Number(body(".zodiac button[aria-disabled='true']").match(/opacity\s*:\s*([\d.]+)/)?.[1])).toBeLessThan(1);
  });
});

describe('the focus readouts', () => {
  it('stand beneath the calm line in a breather', () => {
    const v = ui(breathing());
    const side = render(v.all(hasClass('breather'))[0]!);
    expect(side.indexOf('Step away. The hive is working.')).toBeGreaterThan(-1);
    expect(side.indexOf('Step away. The hive is working.')).toBeLessThan(side.indexOf('aria-label="Zodiac"'));
  });

  it('only read in focus: every buying control in the focus panel is disabled', () => {
    const focus = ui(startFocus(zodiac(), 0)).all(hasClass('focus-panel'));
    expect(focus).toHaveLength(1);
    const buying = findAll(focus, (n) => n.type === 'button' && (n.props['data-sign'] ?? n.props['data-decan'] ?? n.props['data-queen']) !== undefined);
    expect(buying.length).toBeGreaterThan(0);
    expect(buying.every((b) => b.props['aria-disabled'] === true)).toBe(true);
  });
});
