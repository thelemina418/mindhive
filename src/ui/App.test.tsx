import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal, type Signal } from '@preact/signals';
import { App, type Picked } from './App';
import { findAll, findButton as button } from './vnode.test-helper';
import { D } from '../engine/num';
import { advance, apply, initialState, type Action, type GameState } from '../engine/engine';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const THIN = '\u2009';

const withHoney = (n: number): GameState => ({ ...initialState(), honey: D(n) });
const noop = () => {};

describe('App', () => {
  it('shows the honey count as a readout through fmt', () => {
    const state = signal(withHoney(12480));
    expect(render(<App state={state} dispatch={noop} now={() => 0} picked={signal(null)} />)).toContain(`Honey · 12${THIN}480`);
  });

  it('uses the shared formatter for large values', () => {
    const state = signal(withHoney(1.23e45));
    expect(render(<App state={state} dispatch={noop} now={() => 0} picked={signal(null)} />)).toContain('Honey · 1.23e45');
  });

  it('offers Begin flow while tending, dispatching beginFlow stamped with the time', () => {
    const sent: Action[] = [];
    const tree = App({ state: signal(initialState()), dispatch: (a) => sent.push(a), now: () => 42, picked: signal(null) });
    expect(button(tree, 'End flow')).toBeUndefined();
    button(tree, 'Begin flow')!.props.onClick();
    expect(sent).toEqual([{ type: 'beginFlow', at: 42 }]);
  });

  describe('honesty report', () => {
    /** Ends a flow session with `away` seconds hidden, through the engine API. */
    const owing = (away: number): GameState => {
      let s = apply(initialState(), { type: 'beginFlow', at: 0 });
      s = apply(s, { type: 'hide', at: 0 });
      s = advance(s, away, 'flow');
      s = apply(s, { type: 'show', at: away * 1000 });
      return apply(s, { type: 'endFlow', at: away * 1000 });
    };

    it('shows only Away N min — Working · Not working while a report is owed', () => {
      const html = render(<App state={signal(owing(840))} dispatch={noop} now={() => 0} picked={signal(null)} />);
      expect(html).toMatch(/Away 14 min — <button[^>]*>Working<\/button> · <button[^>]*>Not working<\/button>/);
      expect(html).not.toContain('Begin flow');
    });

    it('sends the answer stamped with the time', () => {
      const sent: Action[] = [];
      const tree = App({ state: signal(owing(840)), dispatch: (a) => sent.push(a), now: () => 7, picked: signal(null) });
      button(tree, 'Working')!.props.onClick();
      button(tree, 'Not working')!.props.onClick();
      expect(sent).toEqual([
        { type: 'answerHonesty', working: true, at: 7 },
        { type: 'answerHonesty', working: false, at: 7 },
      ]);
    });

    it('is absent when no report is owed', () => {
      const html = render(<App state={signal(initialState())} dispatch={noop} now={() => 0} picked={signal(null)} />);
      expect(html).not.toContain('Away');
    });
  });

  it('offers End flow during flow, dispatching endFlow stamped with the time', () => {
    const sent: Action[] = [];
    const flowing = apply(initialState(), { type: 'beginFlow', at: 0 });
    const tree = App({ state: signal(flowing), dispatch: (a) => sent.push(a), now: () => 99, picked: signal(null) });
    expect(button(tree, 'Begin flow')).toBeUndefined();
    button(tree, 'End flow')!.props.onClick();
    expect(sent).toEqual([{ type: 'endFlow', at: 99 }]);
  });

  describe('the opening hive', () => {
    const html = () => render(<App state={signal(initialState())} dispatch={noop} now={() => 0} picked={signal(null)} />);
    const count = (state: string) => html().match(new RegExp(`data-state="${state}"`, 'g'))?.length ?? 0;

    it('draws the hive as an SVG', () => {
      expect(html()).toMatch(/<svg[^>]*class="hive-map"/);
    });

    it('draws the Heart once', () => {
      expect(count('heart')).toBe(1);
    });

    it('draws the two open cells', () => {
      expect(count('open')).toBe(2);
    });

    it('draws the other cells of rings 1 and 2 as qliphoth', () => {
      expect(count('sealed')).toBe(16);
    });

    it('draws rings 3 to 5 as unmapped darkness', () => {
      expect(count('unmapped')).toBe(18 + 24 + 30);
    });

    it('draws rings beyond the arc max radius as unmapped, whatever their state', () => {
      const s = initialState();
      const narrowed = { ...s, hive: { ...s.hive, maxRadius: 1 } };
      const h = render(<App state={signal(narrowed)} dispatch={noop} now={() => 0} picked={signal(null)} />);
      expect(h.match(/data-state="unmapped"/g)).toHaveLength(12 + 18 + 24 + 30);
      expect(h.match(/data-state="open"/g)).toHaveLength(1);
    });

    it('shows the allowance as name · number · effect readouts', () => {
      expect(html()).toContain('☉ Sol · 0 of 1 placed');
      expect(html()).toContain('☽ Luna · 0 of 1 placed');
    });

    it('counts a placed glyph against its allowance', () => {
      const s = initialState();
      const placed = {
        ...s,
        hive: { ...s.hive, contents: { '2,0': { kind: 'glyph', planet: 'Sun', variety: 'Sol' } as const } },
      };
      expect(render(<App state={signal(placed)} dispatch={noop} now={() => 0} picked={signal(null)} />)).toContain('☉ Sol · 1 of 1 placed');
    });

    it('puts no colour in the hive markup itself', () => {
      const svg = html().match(/<svg[\s\S]*<\/svg>/)![0];
      expect(svg).not.toMatch(/#[0-9a-f]{3,8}\b|rgb|hsl|oklch/i);
    });

    it('styles cells, the Heart and qliphoth only in gold and ground, never a hue', () => {
      const css = readFileSync(join(import.meta.dirname, 'style.css'), 'utf8');
      const rules = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].filter(([, sel]) => /\.(cell|heart|qliphah|unmapped)/.test(sel!));
      expect(rules.length).toBeGreaterThan(0);
      const colours = rules.flatMap(([, , body]) =>
        [...body!.matchAll(/(?:fill|stroke|color|background)\s*:\s*([^;]+)/g)].map((m) => m[1]!.trim()),
      );
      expect(colours.every((c) => /^(var\(--(gold|ground)\)|none|transparent)$/.test(c))).toBe(true);
    });
  });

  describe('click-to-pick, click-to-place', () => {
    /** One render of the App, its dispatches collected, against a shared picked signal. */
    const ui = (state: GameState, picked: Signal<Picked | null>, sent: Action[] = []) => {
      const tree = App({ state: signal(state), dispatch: (a) => sent.push(a), now: () => 1234, picked });
      const cell = (k: string) => findAll(tree, (n) => n.props['data-cell'] === k)[0]!;
      const row = (label: string) =>
        findAll(tree, (n) => n.type === 'button' && String(n.props.children).startsWith(label))[0]!;
      const available = () =>
        findAll(tree, (n) => n.props['data-available'] === true).map((n) => n.props['data-cell'] as string);
      return { tree, cell, row, available, click: (n: { props: Record<string, unknown> }) => (n.props.onClick as () => void)() };
    };
    const tending = initialState;
    const flowing = () => apply(initialState(), { type: 'beginFlow', at: 0 });
    const withSolOnA = () => apply(initialState(), { type: 'place', variety: 'Sol', cell: { q: 1, r: 0 }, at: 0 });

    it('picks a glyph from the allowance, showing it inset and the open cells it can go to', () => {
      const picked = signal<Picked | null>(null);
      const first = ui(tending(), picked);
      expect(first.available()).toEqual([]);
      first.click(first.row('☉ Sol'));
      const after = ui(tending(), picked);
      expect(after.row('☉ Sol').props['aria-pressed']).toBe(true);
      expect(after.available().sort()).toEqual(['1,0', '2,0']);
    });

    it('places the picked glyph on an open cell, dispatching place stamped with the time', () => {
      const picked = signal<Picked | null>(null);
      const sent: Action[] = [];
      const first = ui(tending(), picked);
      first.click(first.row('☉ Sol'));
      const then = ui(tending(), picked, sent);
      then.click(then.cell('2,0'));
      expect(sent).toEqual([{ type: 'place', variety: 'Sol', cell: { q: 2, r: 0 }, at: 1234 }]);
      expect(picked.value).toBeNull();
    });

    it('picks up a placed glyph and moves it, dispatching move stamped with the time', () => {
      const picked = signal<Picked | null>(null);
      const sent: Action[] = [];
      const s = withSolOnA();
      const before = ui(s, picked);
      before.click(before.cell('1,0'));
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
      before.click(before.cell('1,0'));
      const after = ui(s, picked, sent);
      after.click(after.row('☉ Sol'));
      expect(sent).toEqual([{ type: 'remove', cell: { q: 1, r: 0 }, at: 1234 }]);
    });

    it('does not pick from an allowance that is all placed', () => {
      const picked = signal<Picked | null>(null);
      const s = withSolOnA();
      const before = ui(s, picked);
      before.click(before.row('☉ Sol'));
      expect(picked.value).toBeNull();
    });

    it('picks and dispatches nothing during flow or a breather', () => {
      const breather: GameState = { ...initialState(), session: { ...initialState().session, mode: 'breather' } };
      for (const s of [flowing(), breather]) {
        const picked = signal<Picked | null>(null);
        const sent: Action[] = [];
        const view = ui(s, picked, sent);
        view.click(view.row('☉ Sol'));
        view.click(view.cell('1,0'));
        expect(picked.value).toBeNull();
        expect(sent).toEqual([]);
      }
    });

    it('shows no cell as available outside tending, even with something picked', () => {
      const picked = signal<Picked | null>({ from: 'allowance', variety: 'Sol' });
      expect(ui(flowing(), picked).available()).toEqual([]);
    });

    it('draws a placed glyph as its planetary symbol with its variety name', () => {
      const html = render(<App state={signal(withSolOnA())} dispatch={noop} now={() => 0} picked={signal(null)} />);
      const cell = html.match(/<g[^>]*data-cell="1,0"[\s\S]*?<\/g>/)![0];
      expect(cell).toMatch(/class="glyph"[^>]*>☉</);
      expect(cell).toMatch(/class="variety"[^>]*>Sol</);
    });
  });
});
