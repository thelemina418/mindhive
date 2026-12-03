import { expect } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal } from '@preact/signals';
import type { VNode } from 'preact';
import { App, type BeginDraft } from './App';
import { findAll } from './vnode.test-helper';
import type { Action, GameState } from '../engine/engine';

const noop = () => {};

/**
 * Test helper: the App over `state` with the dialog draft in `begin`, re-rendered on each read so clicks show.
 * `sent` holds what it dispatches but the plan's writes, which are tested on their own (spec 13).
 */
export const ui = (state: GameState, begin = signal<BeginDraft | null>(null)) => {
  const sent: Action[] = [];
  const tree = () => App({ state: signal(state), dispatch: (a) => a.type !== 'setPlan' && sent.push(a), now: () => 42, picked: signal(null), drag: signal(null), inspected: signal(null), begin });
  const html = () => render(<App state={signal(state)} dispatch={noop} now={() => 42} picked={signal(null)} drag={signal(null)} inspected={signal(null)} begin={begin} />);
  const find = (match: (n: VNode<Record<string, unknown>>) => boolean) => findAll(tree(), match as never);
  const click = (label: string) => {
    const hit = find((n) => n.type === 'button' && n.props.children === label);
    expect(hit, label).toHaveLength(1);
    (hit[0]!.props.onClick as () => void)();
  };
  const choose = (name: string, value: string) =>
    (find((n) => n.props.name === name)[0]!.props.onInput as (e: unknown) => void)({ currentTarget: { value } });
  return { sent, begin, html, find, click, choose };
};
