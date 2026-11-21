import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal } from '@preact/signals';
import type { VNode } from 'preact';
import { App } from './App';
import { D } from '../engine/num';
import { advance, apply, initialState, type Action, type GameState } from '../engine/engine';

const THIN = '\u2009';

const withHoney = (n: number): GameState => ({ ...initialState(), honey: D(n) });
const noop = () => {};

/** The first button in App's own output (no DOM needed), found by its label. */
function button(tree: VNode, label: string): VNode<{ onClick: () => void }> | undefined {
  const props = tree.props as { children?: unknown };
  if (tree.type === 'button' && props.children === label) return tree as VNode<{ onClick: () => void }>;
  const kids = ([] as unknown[]).concat(props.children ?? []);
  for (const k of kids) {
    if (k && typeof k === 'object' && 'props' in k) {
      const hit = button(k as VNode, label);
      if (hit) return hit;
    }
  }
  return undefined;
}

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
});
