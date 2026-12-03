/** The planet row, the Zodiac from the first screen, and the focus panel's per-sign counts (spec 10, #82). */
import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal, type Signal } from '@preact/signals';
import type { VNode } from 'preact';
import { App, type Inspected, type Picked } from './App';
import { findAll } from './vnode.test-helper';
import { cssRules } from './css.test-helper';
import { D } from '../engine/num';
import { advance, advanceTo, apply, initialState, reveal, type Action, type GameState, type Hex } from '../engine/engine';
import { startFocus } from '../engine/focus.test-helper';

type Node = VNode<Record<string, unknown> & { children?: unknown }>;
const hasClass = (name: string) => (n: Node) => String(n.props.class ?? '').split(' ').includes(name);
const HOUR = 3600;
const A: Hex = { q: 1, r: 0 };

/** The App over `state`, as a walkable tree and as HTML, its dispatches collected. */
const ui = (
  state: GameState,
  opts: { picked?: Signal<Picked | null>; drag?: Signal<Picked | null>; inspected?: Signal<Inspected | null>; sent?: Action[] } = {},
) => {
  const sent = opts.sent ?? [];
  const props = {
    state: signal(state),
    dispatch: (a: Action) => sent.push(a),
    now: () => 1234,
    picked: opts.picked ?? signal<Picked | null>(null),
    drag: opts.drag ?? signal<Picked | null>(null),
    inspected: opts.inspected ?? signal<Inspected | null>(null),
    begin: signal(null),
  };
  const tree = App(props);
  const all = (match: (n: Node) => boolean) => findAll(tree, match);
  const row = () => all(hasClass('planet-row'))[0]!;
  /** The row's controls, by accessible name (aria-label, else text). */
  const names = () => findAll(row(), (n) => n.type === 'button').map((n) => String(n.props['aria-label'] ?? n.props.children));
  const planet = (p: string) => findAll(row(), (n) => n.type === 'button' && n.props['data-planet'] === p)[0]!;
  const named = (label: string) => findAll(row(), (n) => n.type === 'button' && (n.props['aria-label'] ?? n.props.children) === label)[0]!;
  const cell = (k: string) => all((n) => n.props['data-cell'] === k)[0]!;
  return { sent, tree, all, row, names, planet, named, cell, html: () => render(<App {...props} />) };
};
const click = (n: Node) => (n.props.onClick as (e: { shiftKey: boolean }) => void)({ shiftKey: false });
const press = (n: Node) => (n.props.onPointerDown as (e: unknown) => void)({ pointerId: 1, currentTarget: {} });
/** The share of a planet's ring filled, as its fill's dash: `60 100` is 60%. */
const ring = (n: Node) => findAll(n, (c) => c.type === 'circle' && hasClass('fill')(c))[0]?.props['stroke-dasharray'];

/** ☿ unsealed at level 3 after a swarm: Hermes and Thoth share its 4. */
const mercury = (): GameState => reveal({ ...initialState(), swarms: 1, unsealed: ['Mercury'], planetTime: { Mercury: 3 * HOUR } });
const withSolOnA = () => apply(initialState(), { type: 'place', variety: 'Sol', cell: A, at: 0 });

describe('the first screen', () => {
  it('holds the Zodiac, open on its table: ♌ Leo and ♋ Cancer with their cost, muted, the other ten sealed', () => {
    const v = ui(initialState());
    const table = v.all((n) => n.type === 'table' && n.props['aria-label'] === 'Zodiac');
    expect(table).toHaveLength(1);
    const signs = findAll(table, (n) => n.type === 'button' && n.props['data-sign'] !== undefined);
    const open = signs.filter((b) => !hasClass('sealed')(b));
    expect(open.map((b) => b.props.children)).toEqual(['♋\uFE0E Cancer · 0 · 80', '♌\uFE0E Leo · 0 · 50']);
    expect(open.map((b) => b.props['aria-disabled'])).toEqual([true, true]);
    expect(signs.filter(hasClass('sealed'))).toHaveLength(10);
  });

  it('shows no tab strip', () => {
    expect(ui(initialState()).all((n) => n.props.role === 'tab')).toHaveLength(0);
  });
});

describe('the planet row', () => {
  it('stands beneath the ledger, after the arc block, in tending, focus and a breather', () => {
    const breather: GameState = { ...initialState(), session: { ...initialState().session, mode: 'breather' } };
    for (const s of [initialState(), startFocus(initialState(), 0), breather]) {
      const screen = ui(s).tree as Node;
      const children = (screen.props.children as unknown[]).filter(Boolean) as Node[];
      const ledger = children.findIndex((c) => (c.type as { name?: string }).name === 'Ledger');
      const bar = children[ledger + 1]!;
      expect(bar.props.class, s.session.mode).toBe('planet-bar');
      const inBar = ((Array.isArray(bar.props.children) ? bar.props.children : [bar.props.children]) as Node[]).map((c) => (c.type as { name?: string }).name);
      expect(inBar, s.session.mode).toEqual(['ArcBlock', 'PlanetRow']);
    }
  });

  it('shows ☉’s Dignity as it does every planet’s (ADR 0013): its factor in its name, its pips beneath', () => {
    const s = reveal({ ...initialState(), habits: [{ id: 'h1', name: 'Writing', planet: 'Sun', archived: false }], habitCount: 1, dignity: { Sun: 3 * HOUR } });
    const v = ui(s);
    expect(v.names()).toContain('☉ Sun · 1 left · Dignity ×1.2');
    expect(findAll(v.planet('Sun'), hasClass('pips')).some(hasClass('none'))).toBe(false);
  });

  it('holds the seven planets in order ☽ ☿ ♀ ☉ ♂ ♃ ♄, then the sigils', () => {
    const v = ui(reveal({ ...initialState(), unsealed: ['Mercury'], hive: { ...initialState().hive, allowance: { planets: { Sun: 1, Moon: 1 }, sigils: { Conduit: 1 } } } }));
    expect(v.names()).toEqual(['☽ Moon · 1 left · Hour ☽', '☿ Mercury · 1 left', '♀ Venus · sealed', '☉ Sun · 1 left', '♂ Mars · sealed', '♃ Jupiter · sealed', '♄ Saturn · sealed', '◇ Conduit · 1 left']);
  });

  it('shows an unsealed planet’s glyph in a ring of its level progress, its left/allowance beneath', () => {
    // ☽ at 1.1 h: level 1 (from 0.5 h), 60% of the way to level 2 (1.5 h).
    const v = ui({ ...initialState(), planetTime: { Moon: 1.1 * HOUR } });
    const moon = v.planet('Moon');
    expect(ring(moon)).toBe('60 100');
    expect(render(moon).replace(/<[^>]+>/g, '')).toBe('☽2/2');
    expect(ring(v.planet('Sun'))).toBe('0 100');
  });

  it('counts down the left of left/allowance as glyphs are placed', () => {
    expect(render(ui(withSolOnA()).planet('Sun')).replace(/<[^>]+>/g, '')).toBe('☉0/1');
  });

  it('stacks the count beneath the glyph', () => {
    expect(cssRules().find((r) => r.sel === '.planet-row button.planet')?.body).toMatch(/flex-direction:\s*column/);
  });

  it('shows a sealed planet as its dim glyph alone: no ring, no count', () => {
    const mars = ui(initialState()).planet('Mars');
    expect(hasClass('sealed')(mars)).toBe(true);
    expect(ring(mars)).toBeUndefined();
    expect(render(mars).replace(/<[^>]+>/g, '')).toBe('♂');
    expect(cssRules().find((r) => r.sel === '.planet-row button.sealed')?.body).toMatch(/opacity:\s*0?\.\d+/);
  });

  it('fills the attuned planet’s ring live in focus', () => {
    const focusing = { ...startFocus(initialState(), 0), planetTime: { Moon: 1.1 * HOUR } };
    expect(ring(ui(focusing).planet('Moon'))).toBe('60 100');
    expect(ring(ui(advance(focusing, 0.3 * HOUR, 'focus')).planet('Moon'))).toBe('90 100');
  });

  it('mutes a planet with nothing left but keeps it in place', () => {
    const v = ui(withSolOnA());
    expect(v.names().slice(0, 4)).toEqual(['☽ Moon · 1 left · Hour ☽', '☿ Mercury · sealed', '♀ Venus · sealed', '☉ Sun · 0 left']);
    expect(hasClass('spent')(v.planet('Sun'))).toBe(true);
    expect(cssRules().find((r) => r.sel === '.planet-row button.spent')?.body).toMatch(/opacity:\s*0?\.\d+/);
  });

  it('scrolls sideways on phones rather than wrapping', () => {
    const body = cssRules().find((r) => r.sel === '.planet-row')!.body;
    expect(body).toMatch(/overflow-x:\s*auto/);
    expect(body).toMatch(/flex-wrap:\s*nowrap/);
  });

  describe('in tending', () => {
    it('picks up a planet’s one variety on a click, shown pressed, with the cells it can go to', () => {
      const picked = signal<Picked | null>(null);
      click(ui(initialState(), { picked }).planet('Sun'));
      expect(picked.value).toEqual({ from: 'allowance', variety: 'Sol' });
      const after = ui(initialState(), { picked });
      expect(after.planet('Sun').props['aria-pressed']).toBe(true);
      expect(after.all((n) => n.props['data-available'] === true).map((n) => n.props['data-cell']).sort()).toEqual(['1,0', '2,0']);
    });

    it('starts a drag of its one variety on a press', () => {
      const drag = signal<Picked | null>(null);
      press(ui(initialState(), { drag }).planet('Moon'));
      expect(drag.value).toEqual({ from: 'allowance', variety: 'Luna' });
    });

    it('picks up nothing from a planet with nothing left', () => {
      const picked = signal<Picked | null>(null);
      const drag = signal<Picked | null>(null);
      const v = ui(withSolOnA(), { picked, drag });
      click(v.planet('Sun'));
      press(v.planet('Sun'));
      expect(picked.value).toBeNull();
      expect(drag.value).toBeNull();
    });

    it('expands a planet with several varieties in place to its varieties, glyph and name, each picked up on a click', () => {
      const inspected = signal<Inspected | null>(null);
      const picked = signal<Picked | null>(null);
      const before = ui(mercury(), { inspected, picked });
      expect(before.names().filter((n) => n.startsWith('☿'))).toEqual(['☿ Mercury · 4 left']);
      click(before.planet('Mercury'));
      expect(picked.value).toBeNull();
      const open = ui(mercury(), { inspected, picked });
      expect(open.names().filter((n) => n.startsWith('☿'))).toEqual(['☿ Mercury · 4 left', '☿ Hermes', '☿ Thoth']);
      expect(open.planet('Mercury').props['aria-expanded']).toBe(true);
      click(open.named('☿ Thoth'));
      expect(picked.value).toEqual({ from: 'allowance', variety: 'Thoth' });
      expect(ui(mercury(), { inspected, picked }).named('☿ Thoth').props['aria-pressed']).toBe(true);
    });

    it('lays the varieties over the row beside their planet, so no other planet moves along', () => {
      const v = ui(mercury(), { inspected: signal<Inspected | null>('Mercury') });
      const li = findAll(v.row(), (n) => n.type === 'li' && findAll(n, (c) => c.props['data-planet'] === 'Mercury').length > 0)[0]!;
      // The varieties stand in one overlay, taken out of the row's flow and positioned from their planet.
      const [overlay] = findAll(li, hasClass('varieties'));
      expect(findAll(overlay!, (n) => n.type === 'button').map((n) => n.props.children)).toEqual(['☿ Hermes', '☿ Thoth']);
      const rule = (sel: string) => cssRules().find((r) => r.sel === sel)?.body ?? '';
      expect(rule('.planet-row li')).toMatch(/position:\s*relative/);
      expect(rule('.planet-row .varieties')).toMatch(/position:\s*absolute/);
      expect(rule('.planet-row .varieties')).toMatch(/left:\s*100%/);
      // Opaque over the planets it covers, and above them.
      expect(rule('.planet-row .varieties')).toMatch(/background:\s*var\(--ground\)/);
      expect(rule('.planet-row .varieties')).toMatch(/z-index:\s*\d+/);
      // Nothing about an expanded planet's own box changes its width in the row.
      expect(cssRules().filter((r) => /\.expanded\b/.test(r.sel) && /width|flex|margin|padding/.test(r.body))).toEqual([]);
    });

    it('drags from the expanded varieties or from the planet itself', () => {
      const drag = signal<Picked | null>(null);
      press(ui(mercury(), { drag, inspected: signal<Inspected | null>('Mercury') }).named('☿ Thoth'));
      expect(drag.value).toEqual({ from: 'allowance', variety: 'Thoth' });
      const fresh = signal<Picked | null>(null);
      press(ui(mercury(), { drag: fresh }).planet('Mercury'));
      expect(fresh.value).toEqual({ from: 'allowance', variety: 'Hermes' });
    });

    it('does not expand outside tending', () => {
      const v = ui(startFocus(mercury(), 0), { inspected: signal<Inspected | null>('Mercury') });
      expect(v.names().filter((n) => n.startsWith('☿'))).toEqual(['☿ Mercury · 4 left']);
    });

    it('takes a glyph dragged from the hive back when dropped on the row', () => {
      const drag = signal<Picked | null>({ from: 'cell', cell: A });
      const sent: Action[] = [];
      const v = ui(withSolOnA(), { drag, sent });
      expect(v.row().props['data-return']).toBe(true);
      (v.row().props.onPointerUp as () => void)();
      expect(sent).toEqual([{ type: 'remove', cell: A, at: 1234 }]);
    });

    it('takes back a glyph picked up from the hive on a click on any planet', () => {
      const picked = signal<Picked | null>({ from: 'cell', cell: A });
      const sent: Action[] = [];
      click(ui(withSolOnA(), { picked, sent }).planet('Moon'));
      expect(sent).toEqual([{ type: 'remove', cell: A, at: 1234 }]);
      expect(picked.value).toBeNull();
    });

    it('takes nothing back from a drag that began on the row', () => {
      const drag = signal<Picked | null>({ from: 'allowance', variety: 'Luna' });
      const sent: Action[] = [];
      (ui(withSolOnA(), { drag, sent }).row().props.onPointerUp as () => void)();
      expect(sent).toEqual([]);
    });
  });

  it('draws its placing controls disabled during focus or a breather, and enabled in tending', () => {
    const allowance = { planets: { Sun: 1, Moon: 1 }, sigils: { Conduit: 1 } };
    const base = reveal({ ...initialState(), hive: { ...initialState().hive, allowance } });
    const breather: GameState = { ...base, session: { ...base.session, mode: 'breather' } };
    const placing = (s: GameState) => findAll(ui(s).row(), (n) => n.type === 'button' && !hasClass('sealed')(n));
    for (const s of [startFocus(base, 0), breather]) {
      expect(placing(s).length).toBeGreaterThanOrEqual(3);
      expect(placing(s).map((b) => b.props['aria-disabled'])).toEqual(placing(s).map(() => true));
    }
    expect(placing(base).some((b) => b.props['aria-disabled'])).toBe(false);
    const rule = cssRules().find((r) => r.sel.split(',').map((x) => x.trim()).includes(".planet-row button[aria-disabled='true']"));
    expect(Number(rule?.body.match(/opacity\s*:\s*([\d.]+)/)?.[1])).toBeLessThan(1);
  });

  describe('marks the Hour and the habit’s planet (spec 15)', () => {
    /** Writing ☿ (h1) and Reading ☽ (h2), ☿ and ♃ unsealed. */
    const habits = (): GameState =>
      apply(apply({ ...initialState(), unsealed: ['Mercury', 'Jupiter'] }, { type: 'createHabit', name: 'Writing', planet: 'Mercury', at: 0 }), { type: 'createHabit', name: 'Reading', planet: 'Moon', at: 0 });
    const PLANETS = ['Sun', 'Moon', 'Mercury', 'Jupiter'] as const;
    const hour = (s: GameState) => PLANETS.filter((p) => hasClass('hour')(ui(s).planet(p)));
    const habit = (s: GameState) => PLANETS.filter((p) => findAll(ui(s).planet(p), hasClass('practice')).length > 0);
    const marks = (s: GameState) => ({ hour: hour(s), habit: habit(s) });

    it('in tending, the Plan’s Hour and habit, following the Plan as it changes', () => {
      expect(marks(apply(habits(), { type: 'setPlan', habit: 'h2', at: 0 }))).toEqual({ hour: ['Moon'], habit: ['Moon'] });
      expect(marks(apply(habits(), { type: 'setPlan', habit: 'h1', hour: 'Jupiter', at: 0 }))).toEqual({ hour: ['Jupiter'], habit: ['Mercury'] });
    });

    it('with no habit, the Hour alone', () => {
      expect(marks(apply(habits(), { type: 'setPlan', habit: null, hour: 'Jupiter', at: 0 }))).toEqual({ hour: ['Jupiter'], habit: [] });
    });

    it('in focus, the session’s, whatever was planned before', () => {
      const planned = apply(habits(), { type: 'setPlan', habit: 'h1', length: 25, at: 0 });
      expect(marks(apply(planned, { type: 'beginFocus', habit: 'h2', minutes: 25, hour: 'Jupiter', at: 0 }))).toEqual({ hour: ['Jupiter'], habit: ['Moon'] });
    });

    it('in a breather, the session’s that banked it', () => {
      const s = apply(habits(), { type: 'beginFocus', habit: 'h2', minutes: 25, hour: 'Mercury', at: 0 });
      const breather: GameState = { ...s, session: { ...s.session, mode: 'breather', habit: null, hour: null } };
      expect(marks(breather)).toEqual({ hour: ['Mercury'], habit: ['Moon'] });
    });

    it('says so in their names, and never says fed', () => {
      const v = ui(apply(habits(), { type: 'setPlan', habit: 'h1', hour: 'Jupiter', at: 0 }));
      expect(v.planet('Jupiter').props['aria-label']).toBe('♃ Jupiter · 1 left · Hour ♃');
      expect(v.planet('Mercury').props['aria-label']).toBe('☿ Mercury · 1 left · Writing');
      expect(v.html()).not.toMatch(/\bfed\b/);
      const both = ui(apply(habits(), { type: 'setPlan', habit: 'h2', at: 0 }));
      expect(both.planet('Moon').props['aria-label']).toBe('☽ Moon · 1 left · Reading · Hour ☽');
    });

    it('the Hour ringed at full stroke, even where the row is drawn disabled; the habit’s lozenge filled gold', () => {
      const rules = cssRules();
      const body = (sel: string) => rules.filter((r) => r.sel.split(',').map((x) => x.trim()).includes(sel)).map((r) => r.body).join(';');
      expect(body('.planet-row button.hour')).toMatch(/opacity:\s*1\b/);
      expect(body('.planet-row button.hour .ring .track')).toMatch(/opacity:\s*1\b/);
      expect(body('.planet-row .pips .practice')).toMatch(/background:\s*var\(--gold\)/);
      expect(rules.some((r) => /\.fed\b/.test(r.sel))).toBe(false);
    });
  });

  describe('sets the sigils apart at the row’s end (spec 13)', () => {
    const withConduit = () => reveal({ ...initialState(), hive: { ...initialState().hive, allowance: { planets: { Sun: 1, Moon: 1 }, sigils: { Conduit: 1 } } } });

    it('after the planets, under a Sigils label', () => {
      const v = ui(withConduit());
      const items = findAll(v.row(), (n) => n.type === 'li');
      const last = items[items.length - 1]!;
      expect(hasClass('sigils')(last)).toBe(true);
      expect(render(last).replace(/<[^>]+>/g, '')).toBe('Sigils◇ Conduit · 1 left');
      expect(findAll(last, (n) => n.type === 'button').map((b) => b.props.children)).toEqual(['◇ Conduit · 1 left']);
    });

    it('by a rule', () => {
      expect(cssRules().find((r) => r.sel === '.planet-row .sigils')?.body).toMatch(/border-left:\s*1px solid var\(--gold\)/);
    });

    it('with no section while there are none', () => {
      expect(ui(initialState()).all(hasClass('sigils'))).toEqual([]);
    });
  });

  it('never draws a disabled planet dimmer than a sealed one', () => {
    const opacity = (sel: string) => Number(cssRules().find((r) => r.sel.split(',').map((x) => x.trim()).includes(sel))?.body.match(/opacity\s*:\s*([\d.]+)/)?.[1]);
    expect(opacity(".planet-row button[aria-disabled='true']")).toBeGreaterThanOrEqual(opacity('.planet-row button.sealed'));
  });

  it('picks and dispatches nothing during focus or a breather', () => {
    const breather: GameState = { ...initialState(), session: { ...initialState().session, mode: 'breather' } };
    for (const s of [startFocus(initialState(), 0), breather]) {
      const picked = signal<Picked | null>(null);
      const drag = signal<Picked | null>(null);
      const sent: Action[] = [];
      const v = ui(s, { picked, drag, sent });
      click(v.planet('Sun'));
      press(v.planet('Sun'));
      expect(picked.value).toBeNull();
      expect(drag.value).toBeNull();
      expect(sent).toEqual([]);
    }
  });
});

describe('the planet readout in the Inspector', () => {
  const inspector = (s: GameState, planet: Inspected) =>
    render(ui(s, { inspected: signal<Inspected | null>(planet) }).all((n) => n.props['aria-label'] === 'Inspector')[0]!)
      .split('</p>')
      .map((l) => l.replace(/<[^>]+>/g, ''))
      .filter(Boolean);

  it('is shown by a click on any planet, sealed or not, in any mode', () => {
    for (const s of [initialState(), startFocus(initialState(), 0)]) {
      for (const p of ['Sun', 'Saturn'] as const) {
        const inspected = signal<Inspected | null>(null);
        click(ui(s, { inspected }).planet(p));
        expect(inspected.value).toBe(p);
      }
    }
  });

  it('reads an unsealed planet’s name, level, progress and allowance', () => {
    expect(inspector({ ...initialState(), planetTime: { Moon: 1.1 * HOUR } }, 'Moon')).toEqual(['☽ Moon · Lv 1', '1.1h of 1.5h to Lv 2', '2 left of 2', 'Dignity none · no habit']);
    // ☉ by its own table, from all focus (spec 14).
    expect(inspector({ ...initialState(), planetTime: { Sun: 1.1 * HOUR } }, 'Sun')).toEqual(['☉ Sun · Lv 1', '1.1h of 2.0h to Lv 2', '2 left of 2', 'Dignity none · no habit']);
  });

  it('reads a sealed planet’s, and its sanctum', () => {
    expect(inspector(initialState(), 'Mercury')).toEqual(['☿ Mercury · sealed · Lv 0', '0.0h of 0.5h to Lv 1', '0 left of 0', 'Dignity none · no habit', 'Unsealed by conquering ☿ Sanctum · Mercury']);
  });
});

describe('the focus panel', () => {
  /** Sol on A, focus begun at 0, with `honey`. */
  const focusing = (honey: number): GameState => ({ ...startFocus(withSolOnA(), 0), honey: D(honey) });
  const panel = (s: GameState) => ui(s).all(hasClass(s.session.mode === 'focus' ? 'focus-panel' : 'breather'))[0]!;
  const rows = (s: GameState) => findAll(panel(s), (n) => n.type === 'tr' && n.props['data-sign'] !== undefined);
  const rowText = (s: GameState, sign: string) => render(rows(s).find((r) => r.props['data-sign'] === sign)!).replace(/<[^>]+>/g, '');

  it('shows the Zodiac with its prices, each sign followed by the levels the honey buys now: ♌ Leo · 0 · 50 · ×2', () => {
    // 130 honey: ♌ 50 + 80, ♋ 80.
    expect(rows(focusing(130))).toHaveLength(12);
    expect(rowText(focusing(130), 'Leo')).toBe('♌\uFE0E Leo · 0 · 50 · ×2');
    expect(rowText(focusing(130), 'Cancer')).toBe('♋\uFE0E Cancer · 0 · 80 · ×1');
  });

  it('shows no count on a sign it can’t afford a level of, and a sealed sign’s dim glyph alone', () => {
    expect(rowText(focusing(79), 'Cancer')).toBe('♋\uFE0E Cancer · 0 · 80');
    expect(rowText(focusing(1e9), 'Gemini')).toBe('♊\uFE0E');
  });

  it('shows each revealed decan by its ruler and level only, its price and count in the Inspector (spec 16)', () => {
    const s: GameState = { ...startFocus(reveal({ ...initialState(), swarms: 1, unsealed: ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'] }), 0), honey: D(1.8e7), revealedDecans: ['Aries I', 'Aries II'] };
    // Aries I: 6e6 then 1.08e7 (×1.8); Aries II: 1.2e7.
    const aries = rows(s)[0]!;
    expect(findAll(aries, (n) => n.type === 'td').map((td) => render(td).replace(/<[^>]+>/g, ''))).toEqual(['♂ 0', '☉ 0', '']);
  });

  it('can’t be acted on: every sign in it is disabled, however much honey there is', () => {
    const signs = findAll(panel(focusing(1e6)), (n) => n.type === 'button' && n.props['data-sign'] !== undefined);
    expect(signs).toHaveLength(12);
    expect(signs.every((b) => b.props['aria-disabled'] === true)).toBe(true);
  });

  it('has no level bar and no Ready to tend line', () => {
    const html = render(panel({ ...focusing(130), planetTime: { Sun: 1.1 * HOUR } }));
    expect(html).not.toContain('Lv');
    expect(html).not.toContain('Ready to tend');
  });

  it('shows the counts beneath the calm line in a breather', () => {
    // Sol on A, 50 visible minutes of focus, dismissed: a breather taken, 19 s in, with 130 honey.
    let b = advanceTo(advanceTo(startFocus(withSolOnA(), 0, 50), 0), 3_000_000);
    b = apply(apply(apply(b, { type: 'endFocus', at: 3_000_000 }), { type: 'dismiss', at: 3_000_000 }), { type: 'takeBreather', at: 3_000_000 });
    const breather = { ...advanceTo(b, 3_019_000), honey: D(130) };
    const html = render(ui(breather).all(hasClass('side'))[0]!);
    expect(html.indexOf('Step away. The hive is working.')).toBeGreaterThan(-1);
    expect(html.indexOf('Step away.')).toBeLessThan(html.indexOf('Leo · 0 · 50 · ×2'));
  });
});
