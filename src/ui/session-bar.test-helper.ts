/** The App and the game states the session bar's and the one-screen layout's tests render. */
import { expect } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal } from '@preact/signals';
import { h, type VNode } from 'preact';
import { App, type View } from './App';
import { openDraft } from './BeginFocusDialog';
import { findAll } from './vnode.test-helper';
import { advance, advanceTo, apply, initialState, type Action, type GameState } from '../engine/engine';
import { startFocus } from '../engine/focus.test-helper';

type Node = VNode<Record<string, unknown> & { children?: unknown }>;
const classes = (n: Node) => String(n.props.class ?? '').split(' ');
export const hasClass = (name: string) => (n: Node) => classes(n).includes(name);

/** The App over `state`, rendered both as HTML and as a walkable tree. */
export const ui = (state: GameState, opts: { view?: View; begin?: boolean } = {}) => {
  const sent: Action[] = [];
  const view = signal<View>(opts.view ?? 'hive');
  const begin = signal(opts.begin ? openDraft(state) : null);
  const props = {
    state: signal(state),
    dispatch: (a: Action) => sent.push(a),
    now: () => 5,
    picked: signal(null),
    drag: signal(null),
    inspected: signal(null),
    begin,
    view,
  };
  const tree = () => App(props);
  const html = () => render(h(App, props));
  const only = (match: (n: Node) => boolean) => {
    const hits = findAll(tree(), match);
    expect(hits).toHaveLength(1);
    return hits[0]!;
  };
  const bar = () => only(hasClass('session-bar'));
  const barHtml = () => render(bar());
  /** Each bar button's accessible name: its aria-label, else its text. */
  const barButtons = () => findAll(bar(), (n) => n.type === 'button').map((n) => n.props['aria-label'] ?? n.props.children);
  const click = (label: string) => {
    const hit = findAll(tree(), (n) => n.type === 'button' && n.props.children === label);
    expect(hit, label).toHaveLength(1);
    (hit[0]!.props.onClick as () => void)();
  };
  return { sent, view, begin, tree, html, only, bar, barHtml, barButtons, click };
};

/** A first session of one minute, ended and dismissed back to tending: the views are disclosed. */
export const played = () => {
  const s = apply(advance(startFocus(initialState(), 0), 60, 'focus'), { type: 'endFocus', at: 60_000 });
  return apply(s, { type: 'dismiss', at: 60_000 });
};
/** `played`, its plan cleared: Begin focus opens the sheet, as before the first session. */
export const unplanned = (): GameState => ({ ...played(), plan: { habit: null, hour: null, length: null } });
/** `played` with an untimed plan on Writing ☽. */
export const untimedPlan = (): GameState => ({ ...played(), plan: { habit: 'h1', hour: null, length: 'untimed' } });
/** 236 s into an untimed session on Writing ☽. */
export const counting = () => advance(apply(played(), { type: 'beginFocus', habit: 'h1', minutes: null, at: 120_000 }), 236, 'focus');
/** 236 s into a 25-minute session: 21:04 left. */
export const focusing = () => advance(startFocus(played(), 120_000), 236, 'focus');
/** Sol on A, 50 visible minutes of focus, dismissed: a 10-minute breather banked. */
export const banked = () => {
  let s = apply(initialState(), { type: 'place', variety: 'Sol', cell: { q: 1, r: 0 }, at: 0 });
  s = advanceTo(startFocus(s, 0, 50), 0);
  s = apply(advanceTo(s, 3_000_000), { type: 'endFocus', at: 3_000_000 });
  return apply(s, { type: 'dismiss', at: 3_000_000 });
};
/** 19 s into the 10-minute breather: 9:41 left. */
export const breathing = () => advanceTo(apply(banked(), { type: 'takeBreather', at: 3_000_000 }), 3_019_000);
/** A 10-minute session ended with the tab hidden 14 minutes past its plan: the honesty question is owed. */
export const owing = (minutes: number | null = 10) => {
  let s = startFocus(initialState(), 0, minutes as number);
  s = apply(s, { type: 'hide', at: 0 });
  s = advance(s, minutes === null ? 840 + 1800 : 600 + 840, 'focus');
  s = apply(s, { type: 'show', at: 1_440_000 });
  return apply(s, { type: 'endFocus', at: 1_440_000 });
};

export const status = (s: GameState) => render(ui(s).only(hasClass('status')));
export const clock = (s: GameState) => ui(s).only((n) => n.props.role === 'timer');
export const progress = (s: GameState) => String((ui(s).only(hasClass('progress')).props.style as Record<string, string>).transform);
