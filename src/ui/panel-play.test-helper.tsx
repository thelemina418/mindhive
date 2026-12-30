/** Test helper: the App on the hive screen, drawn through a host on a fake clock, with its tending panel's controls found by name. */
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { createHost } from './host';
import { advanceTo, apply, initialState, type GameState, type ShellId } from '../engine/engine';

/** One thing done: past a new game's first session, so the whole screen is there (`stageOf`), and no card but the first. */
export const BEGUN: GameState['history'] = [{ kind: 'breather', at: 0, seconds: 60 }];

/** A new game on `shell`, its Opening seen and the whole screen there, with a Writing habit (h1) on ☽ and a Running habit (h2) on ♂. */
export function opened(shell: ShellId = 'propylaia'): GameState {
  return [
    { type: 'seeOpening', at: 0 } as const,
    { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 } as const,
    { type: 'createHabit', name: 'Running', planet: 'Mars', at: 0 } as const,
  ].reduce<GameState>(apply, { ...advanceTo(initialState(0, shell), 0), history: BEGUN });
}

/** The App drawn for `state`, its clock at `start` ms. `pass` moves the clock on and draws a frame; `click` clicks and draws. */
export function playing(state: GameState = opened(), start = 0) {
  let t = start;
  const host = createHost(state, t);
  const root = document.createElement('div');
  document.body.append(root);
  const selected = signal<string | null>(null);
  const view = signal<View>('hive');
  const draw = () => render(<App state={host.state} dispatch={host.dispatch} now={() => t} view={view} selected={selected} saves={{ exportText: () => '', importText: () => true, clearSave: () => {} }} />, root);
  draw();
  const pass = (ms: number) => {
    t += ms;
    host.frame(t);
    draw();
  };
  return {
    host,
    root,
    selected,
    view,
    at: () => t,
    pass,
    click(el: Element | null | undefined) {
      if (!el) throw new Error('no such control');
      el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      pass(16);
    },
    /** The panel's button of that name. */
    button: (name: string) => [...root.querySelectorAll<HTMLButtonElement>('.panel button')].find((b) => (b.getAttribute('aria-label') ?? b.textContent?.trim()) === name) ?? null,
  };
}

export type Playing = ReturnType<typeof playing>;

/** An element's text, its spaces made one. */
export const textOf = (el: Element | null | undefined): string | undefined => el?.textContent?.replace(/\s+/g, ' ').trim();
