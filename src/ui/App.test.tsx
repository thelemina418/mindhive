import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal } from '@preact/signals';
import { App } from './App';
import { findButton as button } from './vnode.test-helper';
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
    expect(render(<App state={state} dispatch={noop} now={() => 0} />)).toContain(`Honey · 12${THIN}480`);
  });

  it('uses the shared formatter for large values', () => {
    const state = signal(withHoney(1.23e45));
    expect(render(<App state={state} dispatch={noop} now={() => 0} />)).toContain('Honey · 1.23e45');
  });

  it('offers Begin flow while tending, dispatching beginFlow stamped with the time', () => {
    const sent: Action[] = [];
    const tree = App({ state: signal(initialState()), dispatch: (a) => sent.push(a), now: () => 42 });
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
      const html = render(<App state={signal(owing(840))} dispatch={noop} now={() => 0} />);
      expect(html).toMatch(/Away 14 min — <button[^>]*>Working<\/button> · <button[^>]*>Not working<\/button>/);
      expect(html).not.toContain('Begin flow');
    });

    it('sends the answer stamped with the time', () => {
      const sent: Action[] = [];
      const tree = App({ state: signal(owing(840)), dispatch: (a) => sent.push(a), now: () => 7 });
      button(tree, 'Working')!.props.onClick();
      button(tree, 'Not working')!.props.onClick();
      expect(sent).toEqual([
        { type: 'answerHonesty', working: true, at: 7 },
        { type: 'answerHonesty', working: false, at: 7 },
      ]);
    });

    it('is absent when no report is owed', () => {
      const html = render(<App state={signal(initialState())} dispatch={noop} now={() => 0} />);
      expect(html).not.toContain('Away');
    });
  });

  it('offers End flow during flow, dispatching endFlow stamped with the time', () => {
    const sent: Action[] = [];
    const flowing = apply(initialState(), { type: 'beginFlow', at: 0 });
    const tree = App({ state: signal(flowing), dispatch: (a) => sent.push(a), now: () => 99 });
    expect(button(tree, 'Begin flow')).toBeUndefined();
    button(tree, 'End flow')!.props.onClick();
    expect(sent).toEqual([{ type: 'endFlow', at: 99 }]);
  });

  describe('the opening hive', () => {
    const html = () => render(<App state={signal(initialState())} dispatch={noop} now={() => 0} />);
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
      const h = render(<App state={signal(narrowed)} dispatch={noop} now={() => 0} />);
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
      expect(render(<App state={signal(placed)} dispatch={noop} now={() => 0} />)).toContain('☉ Sol · 1 of 1 placed');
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
});
