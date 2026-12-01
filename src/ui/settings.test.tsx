/** The Almanac's Settings group (spec 11, #90): Overrun and Mute, beside Save. */
import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { findAll, textContent } from './vnode.test-helper';
import { advance, apply, initialState, type Action, type GameState } from '../engine/engine';
import { startFocus } from '../engine/focus.test-helper';

/** A first session of one minute, ended and dismissed back to tending: the views are disclosed. */
const played = (): GameState => apply(apply(advance(startFocus(initialState(), 0), 60, 'focus'), { type: 'endFocus', at: 60_000 }), { type: 'dismiss', at: 60_000 });

const ui = (state: GameState, view: View = 'almanac') => {
  const sent: Action[] = [];
  // Save's controls keep their own state (hooks), so the walked tree leaves them out; the HTML has them.
  const props = {
    state: signal(state),
    dispatch: (a: Action) => sent.push(a),
    now: () => 7,
    picked: signal(null),
    drag: signal(null),
    inspected: signal(null),
    begin: signal(null),
    view: signal<View>(view),
  };
  const tree = () => App(props);
  const group = () => findAll(tree(), (n) => n.props['aria-label'] === 'Settings');
  const toggle = (label: string) => findAll(group(), (n) => n.type === 'button' && String(textContent(n)).startsWith(label))[0]!;
  const html = () => render(<App {...props} saves={{ exportText: () => '', importText: () => true }} />);
  return { sent, html, group, toggle };
};

describe('the Settings group', () => {
  it('sits in the Almanac beside Save, holding Overrun and Mute', () => {
    const v = ui(played());
    expect(v.group()).toHaveLength(1);
    const html = v.html();
    // Beside Save: its own block, straight after it.
    expect(html).toMatch(/<summary>Save<\/summary>[\s\S]*<\/details><section[^>]*aria-label="Settings"/);
    expect(textContent(v.group()[0])).toContain('Settings');
  });

  it('reads each setting as name · state, pressed while on', () => {
    const v = ui(played());
    expect(textContent(v.toggle('Overrun'))).toBe('Overrun · on');
    expect(v.toggle('Overrun').props['aria-pressed']).toBe(true);
    expect(textContent(v.toggle('Mute'))).toBe('Mute · off');
    expect(v.toggle('Mute').props['aria-pressed']).toBe(false);
  });

  it('sends the opposite setting on a click, stamped with the time', () => {
    const v = ui({ ...played(), overrun: false, mute: true });
    (v.toggle('Overrun').props.onClick as () => void)();
    (v.toggle('Mute').props.onClick as () => void)();
    expect(v.sent).toEqual([
      { type: 'setOverrun', on: true, at: 7 },
      { type: 'setMute', on: false, at: 7 },
    ]);
  });

  it('is not on the hive', () => {
    expect(ui(played(), 'hive').html()).not.toContain('aria-label="Settings"');
  });
});
