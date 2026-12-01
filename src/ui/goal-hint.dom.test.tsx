// @vitest-environment happy-dom
/**
 * The Goal's Grimoire hint (spec 12): `Route Sol’s qi through ☽` opens the
 * Grimoire's Routes entry from the ledger, once the Grimoire can be visited.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { createHost } from './host';
import { advance, apply, initialState, type Concept, type GameState } from '../engine/engine';
import { startFocus } from '../engine/focus.test-helper';

/** A first session ended and dismissed, so the Grimoire is open to visit, with Sol placed on A beside the Heart. */
function solOnA(): GameState {
  const s = apply(apply(advance(startFocus(initialState(), 0), 60, 'focus'), { type: 'endFocus', at: 60_000 }), { type: 'dismiss', at: 60_000 });
  return apply(s, { type: 'place', variety: 'Sol', cell: { q: 1, r: 0 }, at: 60_000 });
}

function mount(state: GameState) {
  const host = createHost(state, 60_000);
  const view = signal<View>('hive');
  const entry = signal<Concept | null>(null);
  const root = document.createElement('div');
  document.body.append(root);
  act(() => {
    render(<App state={host.state} dispatch={host.dispatch} now={() => 60_000} picked={signal(null)} drag={signal(null)} inspected={signal(null)} begin={signal(null)} view={view} entry={entry} />, root);
  });
  return { root, view, entry, host };
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('the Goal’s Grimoire hint', () => {
  it('opens the Grimoire’s Routes entry from the Goal line, marking it seen', () => {
    const ui = mount(solOnA());
    const goal = [...ui.root.querySelectorAll('.ledger button')].find((b) => b.textContent?.includes('Route Sol’s qi through ☽'));
    expect(goal).toBeDefined();
    act(() => (goal as HTMLButtonElement).click());
    expect(ui.view.value).toBe('grimoire');
    expect(ui.entry.value).toBe('Route');
    expect(ui.root.querySelector('.grimoire-entry h3')?.textContent).toBe('Routes');
    expect(ui.host.state.value.grimoire.seen).toContain('Route');
  });
});
