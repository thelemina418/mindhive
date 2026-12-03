import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal, type Signal } from '@preact/signals';
import { App, type Picked } from './App';
import { findAll, textContent } from './vnode.test-helper';
import { advance, apply, initialState, type Action, type GameState, type Hex } from '../engine/engine';
import { startFocus } from '../engine/focus.test-helper';

const noop = () => {};

describe('App', () => {
  describe('click-to-pick, click-to-place', () => {
    /** One render of the App, its dispatches collected, against a shared picked signal. */
    const ui = (state: GameState, picked: Signal<Picked | null>, sent: Action[] = []) => {
      const tree = App({ state: signal(state), dispatch: (a) => sent.push(a), now: () => 1234, picked, drag: signal(null), inspected: signal(null), begin: signal(null) });
      const cell = (k: string) => findAll(tree, (n) => n.props['data-cell'] === k)[0]!;
      const row = (label: string) =>
        findAll(tree, (n) => n.type === 'button' && String(n.props['aria-label'] ?? n.props.children).startsWith(label))[0]!;
      const available = () =>
        findAll(tree, (n) => n.props['data-available'] === true).map((n) => n.props['data-cell'] as string);
      return {
        tree,
        cell,
        row,
        available,
        click: (n: { props: Record<string, unknown> }) => (n.props.onClick as () => void)(),
        // A double-click picks up a placed glyph (spec 16).
        dbl: (n: { props: Record<string, unknown> }) => (n.props.onDblClick as () => void)(),
      };
    };
    const tending = initialState;
    const focusing = () => startFocus(initialState(), 0);
    const withSolOnA = () => apply(initialState(), { type: 'place', variety: 'Sol', cell: { q: 1, r: 0 }, at: 0 });

    it('picks a glyph from the allowance, showing it inset and the open cells it can go to', () => {
      const picked = signal<Picked | null>(null);
      const first = ui(tending(), picked);
      expect(first.available()).toEqual([]);
      first.click(first.row('☉ Sun'));
      const after = ui(tending(), picked);
      expect(after.row('☉ Sun').props['aria-pressed']).toBe(true);
      expect(after.available().sort()).toEqual(['1,0', '2,0']);
    });

    it('places the picked glyph on an open cell, dispatching place stamped with the time', () => {
      const picked = signal<Picked | null>(null);
      const sent: Action[] = [];
      const first = ui(tending(), picked);
      first.click(first.row('☉ Sun'));
      const then = ui(tending(), picked, sent);
      then.click(then.cell('2,0'));
      expect(sent).toEqual([{ type: 'place', variety: 'Sol', cell: { q: 2, r: 0 }, at: 1234 }]);
      expect(picked.value).toBeNull();
    });

    it('picks up a placed glyph on a double-click and moves it, dispatching move stamped with the time', () => {
      const picked = signal<Picked | null>(null);
      const sent: Action[] = [];
      const s = withSolOnA();
      const before = ui(s, picked);
      before.dbl(before.cell('1,0'));
      const after = ui(s, picked, sent);
      expect(after.cell('1,0').props.class).toContain('picked');
      expect(after.available()).toEqual(['2,0']);
      after.click(after.cell('2,0'));
      expect(sent).toEqual([{ type: 'move', from: { q: 1, r: 0 }, to: { q: 2, r: 0 }, at: 1234 }]);
    });

    it('returns a picked-up glyph to the allowance, dispatching remove', () => {
      const picked = signal<Picked | null>(null);
      const sent: Action[] = [];
      const s = withSolOnA();
      const before = ui(s, picked);
      before.dbl(before.cell('1,0'));
      const after = ui(s, picked, sent);
      after.click(after.row('☉ Sun'));
      expect(sent).toEqual([{ type: 'remove', cell: { q: 1, r: 0 }, at: 1234 }]);
    });

    it('swaps a picked-up glyph with the glyph on the cell clicked, dispatching swap', () => {
      const picked = signal<Picked | null>(null);
      const sent: Action[] = [];
      const s = apply(withSolOnA(), { type: 'place', variety: 'Luna', cell: { q: 2, r: 0 }, at: 0 });
      const before = ui(s, picked);
      before.dbl(before.cell('1,0'));
      const after = ui(s, picked, sent);
      expect(after.available()).toEqual(['2,0']);
      after.click(after.cell('2,0'));
      expect(sent).toEqual([{ type: 'swap', a: { q: 1, r: 0 }, b: { q: 2, r: 0 }, at: 1234 }]);
      expect(picked.value).toBeNull();
    });

    it('shows the planet row as where a glyph picked up from the hive can go back', () => {
      const picked = signal<Picked | null>(null);
      const tray = (v: ReturnType<typeof ui>) => findAll(v.tree, (n) => n.type === 'ul' && String(n.props.class).split(' ').includes('planet-row'))[0]!;
      const before = ui(withSolOnA(), picked);
      expect(tray(before).props['data-return']).toBe(false);
      before.dbl(before.cell('1,0'));
      expect(tray(ui(withSolOnA(), picked)).props['data-return']).toBe(true);
    });

    it('does not pick from an allowance that is all placed', () => {
      const picked = signal<Picked | null>(null);
      const s = withSolOnA();
      const before = ui(s, picked);
      before.click(before.row('☉ Sun'));
      expect(picked.value).toBeNull();
    });

    it('picks and dispatches nothing during focus or a breather', () => {
      const breather: GameState = { ...initialState(), session: { ...initialState().session, mode: 'breather' } };
      for (const s of [focusing(), breather]) {
        const picked = signal<Picked | null>(null);
        const sent: Action[] = [];
        const view = ui(s, picked, sent);
        view.click(view.row('☉ Sun'));
        view.click(view.cell('1,0'));
        expect(picked.value).toBeNull();
        expect(sent).toEqual([]);
      }
    });

    it('shows no cell as available outside tending, even with something picked', () => {
      const picked = signal<Picked | null>({ from: 'allowance', variety: 'Sol' });
      expect(ui(focusing(), picked).available()).toEqual([]);
    });

    it('draws a placed glyph as its planetary symbol with its variety name', () => {
      const html = render(<App state={signal(withSolOnA())} dispatch={noop} now={() => 0} picked={signal(null)} drag={signal(null)} inspected={signal(null)} begin={signal(null)} />);
      const cell = html.match(/<g[^>]*data-cell="1,0"[\s\S]*?<\/g>/)![0];
      expect(cell).toMatch(/class="glyph"[^>]*>☉</);
      expect(cell).toMatch(/class="variety"[^>]*>Sol</);
    });
  });

  describe('active paths', () => {
    const A = { q: 1, r: 0 };
    // Paths are drawn while highlighted (spec 13): ☉'s cell is inspected.
    const at = (s: GameState) => render(<App state={signal(s)} dispatch={noop} now={() => 0} picked={signal(null)} drag={signal(null)} inspected={signal(A)} begin={signal(null)} />);
    const B = { q: 2, r: 0 };
    const withSolAndLuna = () =>
      [{ type: 'place', variety: 'Sol', cell: A, at: 0 }, { type: 'place', variety: 'Luna', cell: B, at: 0 }].reduce(
        (s, a) => apply(s, a as Action),
        initialState(),
      );

    const focusing = (s: GameState): GameState => ({ ...s, session: { ...s.session, mode: 'focus' } });

    it('draws the Samekh line between ☉ and ☽ with its letter at the midpoint while Samekh is active in focus', () => {
      const html = at(focusing(withSolAndLuna()));
      const path = html.match(/<g[^>]*data-path="Samekh"[\s\S]*?<\/g>/)![0];
      // A at (15, 8.66) and B at (30, 17.32), in SVG units.
      expect(path).toMatch(/<line[^>]*x1="15(\.00)?"[^>]*y1="8\.66"[^>]*x2="30(\.00)?"[^>]*y2="17\.32"/);
      expect(path).toMatch(/<text[^>]*x="22\.50"[^>]*y="12\.99"[^>]*>ס<\/text>/);
    });

    it('draws path lines in tending, in focus and in a breather (#96)', () => {
      const s = withSolAndLuna();
      expect(at(s)).toContain('data-path="Samekh"');
      expect(at(focusing(s))).toContain('data-path="Samekh"');
      expect(at({ ...s, session: { ...s.session, mode: 'breather' } })).toContain('data-path="Samekh"');
    });

    it('draws no Samekh line or letter without both a ☉ and a ☽ in one component', () => {
      const s = withSolAndLuna();
      // The map's markup: the paths strip beside the planet row lists ס whether or not it is lit.
      const html = at(focusing(apply(s, { type: 'remove', cell: B, at: 0 }))).match(/<svg[^>]*class="hive-map"[\s\S]*?<\/svg>/)![0];
      expect(html).not.toContain('data-path');
      expect(html).not.toContain('ס');
    });
  });

  describe('route dots', () => {
    /** The qi dots in one render of the App: each its route's source and the tint it carries. */
    const dots = (state: GameState) =>
      findAll(App({ state: signal(state), dispatch: noop, now: () => 0, picked: signal(null), drag: signal(null), inspected: signal(null), begin: signal(null) }), (n) =>
        String(n.props.class).split(' ').includes('qi'),
      ).map((n) => ({ source: n.props['data-source'], tint: n.props['data-tint'] }));
    const withSolOnA = () => apply(initialState(), { type: 'place', variety: 'Sol', cell: { q: 1, r: 0 }, at: 0 });
    const inMode = (s: GameState, mode: 'focus' | 'breather'): GameState => ({ ...s, session: { ...s.session, mode } });

    it('travel each route in focus and in a breather, and not in tending', () => {
      expect(dots(withSolOnA())).toEqual([]);
      for (const mode of ['focus', 'breather'] as const) {
        const seen = dots(inMode(withSolOnA(), mode));
        expect(seen.length).toBeGreaterThan(0);
        expect(seen.every((d) => d.source === '1,0')).toBe(true);
      }
    });

    it('leave a stranded source without dots', () => {
      const solOnB = apply(initialState(), { type: 'place', variety: 'Sol', cell: { q: 2, r: 0 }, at: 0 });
      expect(dots(inMode(solOnB, 'focus'))).toEqual([]);
    });

    it('take the tint along the route: pale gold before Luna, Water after', () => {
      let s = apply(initialState(), { type: 'place', variety: 'Sol', cell: { q: 2, r: 0 }, at: 0 });
      s = apply(s, { type: 'place', variety: 'Luna', cell: { q: 1, r: 0 }, at: 0 });
      // Sol on B → Luna on A → Heart: raw leaving Sol, Water leaving Luna.
      expect(dots(inMode(s, 'focus'))).toEqual([
        { source: '2,0', tint: 'raw' },
        { source: '2,0', tint: 'Water' },
      ]);
    });
  });

  describe('drag to place', () => {
    /** A render of the App with shared picked and drag signals, its dispatches collected. */
    const ui = (state: GameState, drag: Signal<Picked | null>, sent: Action[] = [], picked = signal<Picked | null>(null)) => {
      const tree = App({ state: signal(state), dispatch: (a) => sent.push(a), now: () => 1234, picked, drag, inspected: signal(null), begin: signal(null) });
      const cell = (k: string) => findAll(tree, (n) => n.props['data-cell'] === k)[0]!;
      const row = (label: string) =>
        findAll(tree, (n) => n.type === 'button' && String(n.props['aria-label'] ?? n.props.children).startsWith(label))[0]!;
      const available = () =>
        findAll(tree, (n) => n.props['data-available'] === true).map((n) => n.props['data-cell'] as string);
      const fire = (n: { props: Record<string, unknown> }, name: string) =>
        (n.props[name] as ((e: unknown) => void) | undefined)?.({ pointerId: 1, currentTarget: { releasePointerCapture() {} } });
      const end = () => findAll(tree, (n) => n.type === 'main')[0]!;
      // The planet row, which takes back a glyph dropped anywhere on it.
      const tray = () => findAll(tree, (n) => String(n.props.class ?? '').split(' ').includes('planet-row'))[0]!;
      return { cell, row, available, end, tray, down: (n: never) => fire(n, 'onPointerDown'), up: (n: never) => fire(n, 'onPointerUp') };
    };
    /** Presses on `from`, releases on `to`, and lets the release bubble to the page, re-rendering between. */
    const dragFrom = (state: GameState, from: (v: ReturnType<typeof ui>) => unknown, to: (v: ReturnType<typeof ui>) => unknown, picked = signal<Picked | null>(null)) => {
      const drag = signal<Picked | null>(null);
      const sent: Action[] = [];
      const a = ui(state, drag, sent, picked);
      a.down(from(a) as never);
      const b = ui(state, drag, sent, picked);
      const during = b.available();
      b.up(to(b) as never);
      b.up(b.end() as never);
      return { sent, during, drag, picked };
    };
    const withSolOnA = () => apply(initialState(), { type: 'place', variety: 'Sol', cell: { q: 1, r: 0 }, at: 0 });

    it('drags a glyph from the allowance to an open cell, dispatching place stamped with the time', () => {
      const { sent, drag } = dragFrom(initialState(), (v) => v.row('☉ Sun'), (v) => v.cell('2,0'));
      expect(sent).toEqual([{ type: 'place', variety: 'Sol', cell: { q: 2, r: 0 }, at: 1234 }]);
      expect(drag.value).toBeNull();
    });

    it('drags a glyph from one cell to another, dispatching move stamped with the time', () => {
      const { sent } = dragFrom(withSolOnA(), (v) => v.cell('1,0'), (v) => v.cell('2,0'));
      expect(sent).toEqual([{ type: 'move', from: { q: 1, r: 0 }, to: { q: 2, r: 0 }, at: 1234 }]);
    });

    it('drags a glyph onto another glyph, swapping them', () => {
      const both = apply(withSolOnA(), { type: 'place', variety: 'Luna', cell: { q: 2, r: 0 }, at: 0 });
      const { sent, during } = dragFrom(both, (v) => v.cell('1,0'), (v) => v.cell('2,0'));
      expect(during).toEqual(['2,0']);
      expect(sent).toEqual([{ type: 'swap', a: { q: 1, r: 0 }, b: { q: 2, r: 0 }, at: 1234 }]);
    });

    it('drags a glyph from the hive back to the planet row, dispatching remove', () => {
      const { sent, drag } = dragFrom(withSolOnA(), (v) => v.cell('1,0'), (v) => v.tray());
      expect(sent).toEqual([{ type: 'remove', cell: { q: 1, r: 0 }, at: 1234 }]);
      expect(drag.value).toBeNull();
    });

    it('shows the cells the dragged glyph can go to while dragging', () => {
      expect(dragFrom(initialState(), (v) => v.row('☉ Sun'), (v) => v.cell('2,0')).during.sort()).toEqual(['1,0', '2,0']);
      expect(dragFrom(withSolOnA(), (v) => v.cell('1,0'), (v) => v.cell('2,0')).during).toEqual(['2,0']);
    });

    it('dispatches nothing when dropped on a cell the glyph cannot go to, or off the hive', () => {
      for (const to of ['0,0', '1,-1', '3,0', '1,0']) {
        const { sent, drag } = dragFrom(withSolOnA(), (v) => v.cell('1,0'), (v) => v.cell(to));
        expect(sent).toEqual([]);
        expect(drag.value).toBeNull();
      }
      const { sent, drag } = dragFrom(initialState(), (v) => v.row('☉ Sun'), (v) => v.row('☽ Moon'));
      expect(sent).toEqual([]);
      expect(drag.value).toBeNull();
    });

    it('does not drag from an allowance that is all placed', () => {
      const { sent, during } = dragFrom(withSolOnA(), (v) => v.row('☉ Sun'), (v) => v.cell('2,0'));
      expect(during).toEqual([]);
      expect(sent).toEqual([]);
    });

    it('drags nothing and dispatches nothing during focus or a breather', () => {
      const focusing = startFocus(withSolOnA(), 0);
      const breather: GameState = { ...withSolOnA(), session: { ...initialState().session, mode: 'breather' } };
      for (const s of [focusing, breather]) {
        const froms = [(v: ReturnType<typeof ui>) => v.row('☽ Moon'), (v: ReturnType<typeof ui>) => v.cell('1,0')];
        for (const from of froms) {
          const { sent, during, drag } = dragFrom(s, from, (v) => v.cell('2,0'));
          expect(during).toEqual([]);
          expect(sent).toEqual([]);
          expect(drag.value).toBeNull();
        }
      }
    });

    it('leaves double-click-to-pick unchanged when pressed and released on the same glyph', () => {
      const picked = signal<Picked | null>(null);
      const r = dragFrom(withSolOnA(), (v) => v.cell('1,0'), (v) => v.cell('1,0'), picked);
      expect(r.sent).toEqual([]);
      const view = ui(withSolOnA(), r.drag, r.sent, picked);
      (view.cell('1,0').props.onDblClick as () => void)();
      expect(picked.value).toEqual({ from: 'cell', cell: { q: 1, r: 0 } });
      const after = ui(withSolOnA(), r.drag, r.sent, picked);
      expect(after.available()).toEqual(['2,0']);
    });
  });

  describe('the Inspector', () => {
    const A: Hex = { q: 1, r: 0 };
    const B: Hex = { q: 2, r: 0 };
    const puzzle = () =>
      [
        { type: 'place', variety: 'Sol', cell: B, at: 0 },
        { type: 'place', variety: 'Luna', cell: A, at: 0 },
      ].reduce((s, a) => apply(s, a as Action), initialState());
    const ui = (state: GameState, inspected: Signal<Hex | null>, picked = signal<Picked | null>(null), sent: Action[] = []) => {
      const tree = App({ state: signal(state), dispatch: (a) => sent.push(a), now: () => 1, picked, drag: signal(null), inspected, begin: signal(null) });
      const cell = (k: string) => findAll(tree, (n) => n.props['data-cell'] === k)[0]!;
      const panel = () => findAll(tree, (n) => n.props.class === 'inspector')[0]!;
      const lines = () => findAll(panel(), (n) => n.type === 'p').map(textContent);
      const click = (k: string) => (cell(k).props.onClick as () => void)();
      return { tree, cell, panel, lines, click };
    };

    it('is docked, reading the Heart until a cell is clicked, and stays on that cell from then on', () => {
      const inspected = signal<Hex | null>(null);
      expect(ui(puzzle(), inspected).lines()[0]).toMatch(/^Heart · /);
      ui(puzzle(), inspected).click('2,0');
      expect(ui(puzzle(), inspected).lines()[0]).not.toMatch(/^Heart/);
      expect(ui(startFocus(puzzle(), 0), inspected).lines()[0]).not.toMatch(/^Heart/);
    });

    it('fills with the clicked cell’s readout, in focus as in tending', () => {
      const inspected = signal<Hex | null>(null);
      // Focus begins with a target, the hive's own pick, so Luna diverts into it.
      const focusing = startFocus(puzzle(), 0);
      ui(focusing, inspected).click('1,0');
      expect(inspected.value).toEqual(A);
      expect(ui(focusing, inspected).lines()).toEqual([
        '☽ Luna · Salt · tints 🜄',
        'Fixes 30% of passing qi into Tide',
        'On route from Sol · 1.8 qi/s through',
        'Tide  0  · releases in next breather',
        'Drain 20% · Diverting 0.25 qi/s',
      ]);
    });

    it('updates its numbers as the state advances during focus', () => {
      const inspected = signal<Hex | null>(A);
      const focusing = startFocus(puzzle(), 0);
      expect(ui(advance(focusing, 100, 'focus'), inspected).lines()[3]).toBe('Tide  54  · releases in next breather');
    });

    it('inspects a glyph clicked while tending, and picks up nothing (spec 16)', () => {
      const inspected = signal<Hex | null>(null);
      const picked = signal<Picked | null>(null);
      ui(puzzle(), inspected, picked).click('1,0');
      expect(inspected.value).toEqual(A);
      expect(picked.value).toBeNull();
    });

    it('inspects the cell a click places a glyph on', () => {
      const inspected = signal<Hex | null>(null);
      const picked = signal<Picked | null>({ from: 'allowance', variety: 'Sol' });
      const sent: Action[] = [];
      ui(initialState(), inspected, picked, sent).click('2,0');
      expect(sent).toHaveLength(1);
      expect(inspected.value).toEqual(B);
    });

    it('marks the inspected cell on the map', () => {
      const v = ui(puzzle(), signal<Hex | null>(A));
      expect(v.cell('1,0').props['data-inspected']).toBe(true);
      expect(v.cell('2,0').props['data-inspected']).toBe(false);
    });

    it('never opens on hover: no cell’s enter, over or move handler inspects it', () => {
      const inspected = signal<Hex | null>(null);
      const v = ui(puzzle(), inspected);
      // The map's cells only: the zodiac's signs preview on hover (#91), which never buys.
      // A cell's hover is the held glyph's preview (spec 12), which never inspects.
      const map = findAll(v.tree, (n) => n.props.class === 'hive-map');
      for (const n of findAll(map, () => true)) {
        for (const [p, handler] of Object.entries(n.props)) {
          if (/^on(Pointer|Mouse)(Enter|Over|Move)$/.test(p)) (handler as (e: unknown) => void)({ pointerType: 'mouse' });
        }
      }
      expect(inspected.value).toBeNull();
    });
  });

});
