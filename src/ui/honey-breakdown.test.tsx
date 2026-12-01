import { describe, expect, it } from 'vitest';
import { signal } from '@preact/signals';
import { App, type Inspected, type PanelTab } from './App';
import { findAll, textContent } from './vnode.test-helper';
import { HEART, initialState, type Action, type GameState } from '../engine/engine';

/** One render of the App; the ledger's Honey entry and the Inspector's breakdown. */
const ui = (state: GameState, inspected = signal<Inspected | null>(null)) => {
  const sent: Action[] = [];
  const tree = App({ state: signal(state), dispatch: (a) => sent.push(a), now: () => 0, picked: signal(null), drag: signal(null), inspected, begin: signal(null), tab: signal<PanelTab>('zodiac') });
  const ledger = findAll(tree, (n) => n.props['aria-label'] === 'Ledger')[0];
  const honey = findAll(ledger, (n) => n.type === 'button' && textContent(n).startsWith('Honey'))[0];
  const breakdown = findAll(tree, (n) => n.props['aria-label'] === 'How honey is made')[0];
  return { honey, breakdown };
};

describe('the honey breakdown from the ledger (spec 12)', () => {
  it('opens the Heart’s breakdown in the Inspector when the ledger’s honey is clicked', () => {
    const inspected = signal<Inspected | null>('Leo');
    expect(ui(initialState(), inspected).breakdown).toBeUndefined();
    (ui(initialState(), inspected).honey!.props.onClick as () => void)();
    expect(inspected.value).toEqual(HEART);
    expect(textContent(ui(initialState(), inspected).breakdown)).toContain('Sources');
  });
});
