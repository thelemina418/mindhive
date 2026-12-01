/** The tithe control (spec 12, #99): Light · Even · Heavy beside the ledger's Conquest bar. */
import { describe, expect, it } from 'vitest';
import { signal } from '@preact/signals';
import { App } from './App';
import { entryFor } from './Grimoire';
import { findAll, textContent } from './vnode.test-helper';
import { apply, initialState, NONE_AWAY, reveal, type Action, type GameState, type Hex } from '../engine/engine';
import { startFocus } from '../engine/focus.test-helper';

const A: Hex = { q: 1, r: 0 };
const B: Hex = { q: 2, r: 0 };
const BESIDE_A: Hex = { q: 1, r: -1 };

const run = (s: GameState, ...actions: Action[]): GameState => actions.reduce(apply, s);
const targeted = () =>
  run(initialState(), { type: 'place', variety: 'Sol', cell: B, at: 0 }, { type: 'place', variety: 'Luna', cell: A, at: 0 }, { type: 'target', cell: BESIDE_A, at: 0 });

/** The ledger's tithe control's buttons, with what clicking each dispatches. */
function tithe(s: GameState) {
  const sent: Action[] = [];
  const tree = App({ state: signal(s), dispatch: (a) => sent.push(a), now: () => 7, picked: signal(null), drag: signal(null), inspected: signal(null), begin: signal(null) });
  const ledger = findAll(tree, (n) => n.props['aria-label'] === 'Ledger')[0]!;
  const group = findAll(ledger, (n) => n.props['aria-label'] === 'Tithe')[0];
  const buttons = group ? findAll(group, (n) => n.type === 'button') : [];
  return { group, buttons, sent, labels: buttons.map(textContent), ledgerText: textContent(ledger) };
}

describe('the tithe control', () => {
  it('shows Light · Even · Heavy beside the Conquest bar, the current one pressed', () => {
    const { labels, buttons, ledgerText } = tithe(apply(targeted(), { type: 'setTithe', tithe: 'Even', at: 0 }));
    expect(labels).toEqual(['Light', 'Even', 'Heavy']);
    expect(buttons.map((b) => b.props['aria-pressed'])).toEqual([false, true, false]);
    expect(ledgerText.indexOf('Light')).toBeGreaterThan(ledgerText.indexOf('Conquest'));
  });

  it('sets the tithe in tending', () => {
    const { buttons, sent } = tithe(targeted());
    (buttons[2]!.props.onClick as () => void)();
    expect(sent).toEqual([{ type: 'setTithe', tithe: 'Heavy', at: 7 }]);
  });

  it('is read-only mid-session and while a report is owed', () => {
    for (const s of [startFocus(targeted(), 0, 90), reveal({ ...targeted(), honesty: { ...NONE_AWAY, awaySeconds: 60 } })]) {
      const { buttons, sent, labels } = tithe(s);
      expect(labels).toEqual(['Light', 'Even', 'Heavy']);
      expect(buttons.every((b) => b.props['aria-disabled'] === true)).toBe(true);
      for (const b of buttons) (b.props.onClick as () => void)();
      expect(sent).toEqual([]);
    }
  });

  it('is not shown with no target', () => {
    expect(tithe(run(initialState(), { type: 'place', variety: 'Sol', cell: B, at: 0 })).group).toBeUndefined();
  });
});

describe('the Grimoire entry', () => {
  it('names the three tithes and their shares', () => {
    const { title, body } = entryFor('Tithe');
    expect(title).toBe('Tithe');
    expect(body).toMatch(/Light.*a quarter.*Even.*half.*Heavy.*three quarters/);
  });
});
