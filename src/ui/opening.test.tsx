/** The Opening (#85): one quiet plate shown once before the first screen of a new game, left by Begin or Enter, and the Grimoire's first entry. */
import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { leaveOpeningByKey } from './Opening';
import { findAll } from './vnode.test-helper';
import { startFocus } from '../engine/focus.test-helper';
import { advance, apply, initialState, newGame, type Action, type Concept, type GameState } from '../engine/engine';

/** The Opening's words as the spec sets them, line for line. */
const COPY = [
  'Mindhive',
  'Work on something real. While you focus, your hive works too:',
  'qi flows from your glyphs to the Heart and becomes honey.',
  'Between sessions, tend it. Spend honey, place glyphs,',
  'push back the shells that seal the hive.',
  "Rest when a breather is banked. The hive works harder while you're away.",
  'Begin',
];

const ui = (state: GameState, view: View = 'hive', entry: Concept | null = null) => {
  const sent: Action[] = [];
  const props = { state: signal(state), dispatch: (a: Action) => sent.push(a), now: () => 1234, picked: signal(null), drag: signal(null), inspected: signal(null), begin: signal(null), view: signal(view), entry: signal(entry) };
  const tree = App(props);
  const opening = findAll(tree, (n) => String(n.props.class ?? '') === 'opening')[0];
  return { sent, tree, opening, html: render(<App {...props} />) };
};

/** Rendered markup as text, line breaks and block ends as newlines, entities decoded. */
const lines = (html: string) =>
  html
    .replace(/<br\s*\/?>|<\/(h1|h3|p|button)>/g, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&#39;|&#x27;/g, "'")
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

describe('the Opening', () => {
  it('shows on a new game, in place of the whole screen, with the spec’s words and one Begin button', () => {
    for (const view of ['hive', 'almanac', 'grimoire'] as const) {
      const { opening, html } = ui(newGame(), view);
      expect(opening).toBeDefined();
      expect(lines(html)).toEqual(COPY);
    }
    const { tree } = ui(newGame());
    expect(findAll(tree, (n) => n.type === 'button')).toHaveLength(1);
  });

  it('is left by Begin, which dispatches seeOpening and starts no session', () => {
    const { opening, sent } = ui(newGame());
    const begin = findAll(opening!, (n) => n.type === 'button')[0]!;
    (begin.props.onClick as () => void)();
    expect(sent).toEqual([{ type: 'seeOpening', at: 1234 }]);
    const left = apply(newGame(), sent[0]!);
    expect(left.session.mode).toBe('tending');
    expect(left).toEqual({ ...newGame(), openingSeen: true });
  });

  it('is left by Enter while it shows, and by no other key', () => {
    const sent: Action[] = [];
    leaveOpeningByKey(newGame(), (a) => sent.push(a), 'Escape', 98);
    leaveOpeningByKey(newGame(), (a) => sent.push(a), 'Enter', 99);
    leaveOpeningByKey(initialState(), (a) => sent.push(a), 'Enter', 100);
    expect(sent).toEqual([{ type: 'seeOpening', at: 99 }]);
  });

  it('does not show once left: the first screen follows, and it never comes back', () => {
    const left = apply(newGame(), { type: 'seeOpening', at: 0 });
    const { opening, html } = ui(left);
    expect(opening).toBeUndefined();
    expect(html).toContain('Begin focus');
    expect(ui(apply(left, { type: 'swarm', at: 1 })).opening).toBeUndefined();
    expect(apply(left, { type: 'seeOpening', at: 2 })).toBe(left);
  });

  it('is the Grimoire’s first entry, Opening, seen from the start, with the same words', () => {
    // A first session of one minute, ended and dismissed back to tending: the Grimoire is disclosed.
    const ended = apply(advance(startFocus(initialState(), 0), 60, 'focus'), { type: 'endFocus', at: 60_000 });
    const played = apply(ended, { type: 'dismiss', at: 60_000 });
    const { tree } = ui(played, 'grimoire', 'Opening');
    const list = findAll(tree, (n) => String(n.props.class ?? '') === 'grimoire-list')[0]!;
    const titles = findAll(list, (n) => n.type === 'button').map((b) => render(b).replace(/<[^>]+>/g, ''));
    expect(titles[0]).toBe('Opening');
    const entry = findAll(tree, (n) => String(n.props.class ?? '') === 'grimoire-entry')[0]!;
    const words = lines(render(entry)).slice(1); // after the way back
    expect(words).toEqual(['Opening', COPY.slice(1, 3).join(' '), COPY.slice(3, 5).join(' '), COPY[5]]);
  });
});
