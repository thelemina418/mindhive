import { describe, expect, it } from 'vitest';
import { signal, type Signal } from '@preact/signals';
import { App, type Inspected } from './App';
import { findAll, textContent } from './vnode.test-helper';
import { allCss } from './css.test-helper';
import { initialState, reveal, type GameState } from '../engine/engine';

// The arc named (spec 14) is tested where it stands, in planet-bar.test.tsx.

describe('the fog’s readout', () => {
  const nigredo = 'Beyond this arc. Ring 3 is mapped in the hive the first swarm founds.';
  const tree = (state: GameState, inspected = signal<Inspected | null>(null)) =>
    App({ state: signal(state), dispatch: () => {}, now: () => 0, picked: signal(null), drag: signal(null), inspected, begin: signal(null) });
  const fogOf = (state: GameState, inspected?: Signal<Inspected | null>) => findAll(tree(state, inspected), (n) => n.props.class === 'fog')[0]!;

  it('is one control over the fog as a whole, its readout shown on hover', () => {
    const fog = fogOf(reveal(initialState()));
    expect(fog.props['aria-label']).toBe(nigredo);
    expect(findAll(fog, (n) => n.type === 'title').map(textContent)).toEqual([nigredo]);
  });

  it('opens the readout in the Inspector on a click', () => {
    const inspected = signal<Inspected | null>(null);
    (fogOf(reveal(initialState()), inspected).props.onClick as () => void)();
    expect(inspected.value).toBe('fog');
    const panel = findAll(tree(reveal(initialState()), inspected), (n) => n.props.class === 'inspector')[0]!;
    expect(textContent(panel)).toBe(nigredo);
  });

  it('is drawn above the lattice and below the cells, which stay inert under it', () => {
    expect(allCss()).not.toMatch(/\.fog\s*\{[^}]*pointer-events\s*:\s*none/);
    expect(allCss()).toMatch(/\.cell\.unmapped\s*\{[^}]*pointer-events\s*:\s*none/);
  });
});
