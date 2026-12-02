// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { signal } from '@preact/signals';
import { App, type BeginDraft } from './App';
import { listenForSheetDismissal } from './BeginFocusDialog';
import { advance, apply, initialState, type Action, type GameState } from '../engine/engine';
import { startFocus } from '../engine/focus.test-helper';

/** A first session ended and dismissed: Begin focus is disclosed, with a plan of Writing ☉ for 25 minutes. */
const played = (): GameState => {
  const s = apply(advance(startFocus(initialState(), 0), 60, 'focus'), { type: 'endFocus', at: 60_000 });
  return apply(s, { type: 'dismiss', at: 60_000 });
};

/** The App over `played` in a real (happy-dom) document, its sheet dismissal listening on the document. */
function mount() {
  const begin = signal<BeginDraft | null>(null);
  const sent: Action[] = [];
  const state = signal(played());
  const root = document.createElement('div');
  document.body.append(root);
  const stop = listenForSheetDismissal(document, begin);
  // Each action is applied, so the plan the sheet writes is the one Begin focus reads.
  const dispatch = (a: Action) => {
    sent.push(a);
    state.value = apply(state.value, a);
  };
  act(() => {
    render(<App state={state} dispatch={dispatch} now={() => 0} picked={signal(null)} drag={signal(null)} inspected={signal(null)} begin={begin} />, root);
  });
  const $ = (sel: string) => root.querySelector<HTMLElement>(sel);
  const press = (el: Element) => act(() => void el.dispatchEvent(new Event('pointerdown', { bubbles: true })));
  const click = (el: Element) => act(() => (el as HTMLElement).click());
  const key = (k: string) => act(() => void document.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true })));
  /** Opens the sheet from ▾ and picks 90 minutes in it: a draft that differs from the plan. */
  const openAndChoose = () => {
    click($('[aria-label="Change plan"]')!);
    click([...root.querySelectorAll('.begin-focus button')].find((b) => b.textContent === '90')!);
    expect($('.begin-focus')).not.toBeNull();
  };
  return { begin, sent, root, $, press, click, key, openAndChoose, stop };
}

let cleanup: (() => void) | undefined;
afterEach(() => {
  cleanup?.();
  render(null, document.body);
  document.body.innerHTML = '';
});

describe('the Begin focus sheet', () => {
  it('closes on a click outside it, keeping its draft for the next opening', () => {
    const m = mount();
    cleanup = m.stop;
    m.openAndChoose();
    m.press(m.$('.hive-map')!);
    expect(m.$('.begin-focus')).toBeNull();
    m.click(m.$('[aria-label="Change plan"]')!);
    expect(m.root.querySelector('.begin-focus button[aria-pressed="true"]')?.textContent).toBe('90');
  });

  it('closes on Esc, keeping its draft', () => {
    const m = mount();
    cleanup = m.stop;
    m.openAndChoose();
    m.key('Escape');
    expect(m.$('.begin-focus')).toBeNull();
    m.click(m.$('[aria-label="Change plan"]')!);
    expect(m.root.querySelector('.begin-focus button[aria-pressed="true"]')?.textContent).toBe('90');
  });

  it('stays open on a press inside it, or on another key', () => {
    const m = mount();
    cleanup = m.stop;
    m.openAndChoose();
    m.press(m.$('.begin-focus')!);
    m.key('a');
    expect(m.$('.begin-focus')).not.toBeNull();
  });

  it('starts from the plan, which holds the sheet’s edits, when Begin focus is pressed with the sheet closed (spec 13)', () => {
    const m = mount();
    cleanup = m.stop;
    m.openAndChoose();
    m.key('Escape');
    m.click([...m.root.querySelectorAll('button')].find((b) => b.textContent === 'Begin focus')!);
    expect(m.sent).toEqual([
      { type: 'setPlan', habit: 'h1', length: 90, hour: 'Moon', at: 0 },
      { type: 'beginFocus', habit: 'h1', minutes: 90, at: 0 },
    ]);
  });
});
