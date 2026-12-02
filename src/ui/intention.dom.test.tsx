// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { createHost } from './host';
import { D } from '../engine/num';
import { apply, initialState, type Action, type GameState } from '../engine/engine';

const FRAME = 16;
const localDay = (ms: number) => `d${Math.floor(ms / 86_400_000)}`;

/** The App on the Almanac in a real (happy-dom) document, a habit Writing ☉, and a way to run animation frames. */
function mount() {
  const habit = apply(initialState(), { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 } as Action);
  // One breather in the history opens the Almanac.
  const start: GameState = { ...habit, history: [{ kind: 'breather', at: 0, seconds: 60, honey: D(1), released: D(0) }] };
  const host = createHost(start, 0);
  let clock = 0;
  const root = document.createElement('div');
  document.body.append(root);
  act(() => {
    render(
      <App state={host.state} dispatch={host.dispatch} now={() => clock} picked={signal(null)} drag={signal(null)} inspected={signal(null)} begin={signal(null)} view={signal<View>('almanac')} localDay={localDay} />,
      root,
    );
  });
  const field = () => root.querySelector<HTMLInputElement>('[aria-label="Writing intention, minutes a day"]')!;
  /** A few rendered frames, each moving the clock on and re-rendering the App. */
  const frames = (n = 3) => {
    for (let i = 0; i < n; i++) {
      clock += FRAME;
      act(() => host.frame(clock));
    }
  };
  /** The player types until the field reads `text`, one `input` event. */
  const type = (text: string) =>
    act(() => {
      field().value = text;
      field().dispatchEvent(new Event('input', { bubbles: true }));
    });
  const intention = (s: GameState = host.state.value) => s.intentions.h1 ?? null;
  return { root, field, frames, type, intention };
}

afterEach(() => {
  render(null, document.body);
  document.body.innerHTML = '';
});

describe('the Intention field, typed into across animation frames', () => {
  it('keeps each typed digit through the frames and commits the whole number as it is typed', () => {
    const m = mount();
    act(() => m.field().focus());
    for (const text of ['4', '45']) {
      m.type(text);
      m.frames();
      expect(m.field().value).toBe(text);
    }
    expect(m.intention()).toBe(45);
  });

  it('keeps a number out of range in the field while it has focus, without committing it', () => {
    const m = mount();
    act(() => m.field().focus());
    for (const text of ['2', '20', '200', '2000']) {
      m.type(text);
      m.frames();
    }
    expect(m.field().value).toBe('2000');
    expect(m.intention()).toBe(200);
  });

  it('clears the intention when the field is emptied, and shows the committed value once left', () => {
    const m = mount();
    act(() => m.field().focus());
    m.type('30');
    m.frames();
    m.type('');
    m.frames();
    expect(m.intention()).toBeNull();
    m.type('0');
    m.frames();
    expect(m.field().value).toBe('0');
    act(() => m.field().blur());
    m.frames();
    expect(m.field().value).toBe('');
  });
});
