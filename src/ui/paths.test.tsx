import { describe, expect, it } from 'vitest';
import { signal } from '@preact/signals';
import { App, type Inspected } from './App';
import { inspectPath } from './Inspector';
import { findAll } from './vnode.test-helper';
import { apply, hiveRates, initialState, type Action, type GameState, type Hex } from '../engine/engine';

const A: Hex = { q: 1, r: 0 };
const B: Hex = { q: 2, r: 0 };
/** Ring 2, beside B. */
const NE_OF_B: Hex = { q: 2, r: -1 };

/** Sol on A and Luna on B (Samekh at strength 1), opening `more` cells and placing `more` Lunas there. */
function samekh(...more: Hex[]): GameState {
  const s = initialState();
  const cells = { ...s.hive.cells, ...Object.fromEntries(more.map((c) => [`${c.q},${c.r}`, { kind: 'open' } as const])) };
  const opened: GameState = { ...s, hive: { ...s.hive, cells, allowance: { planets: { Sun: 1, Moon: 1 + more.length }, sigils: {} } } };
  const place = (variety: 'Sol' | 'Luna', cell: Hex): Action => ({ type: 'place', variety, cell, at: 0 });
  return [place('Sol', A), place('Luna', B), ...more.map((c) => place('Luna', c))].reduce(apply, opened);
}

describe('inspectPath', () => {
  it('shows an active path’s name, planets and trump, its effect sentence, and its strength', () => {
    const s = samekh();
    expect(inspectPath('Samekh', hiveRates(s))).toEqual(['ס Samekh · ☉–☽ · Temperance', 'Tide releases ×1.5', 'Active · ×1']);
  });

  it('shows the strength to hundredths, never above what it gives', () => {
    // Two links: 1 + 0.5·ln 2 ≈ 1.3466.
    expect(inspectPath('Samekh', hiveRates(samekh(NE_OF_B)))[2]).toBe('Active · ×1.34');
  });

  it('shows an Albedo path the same way, and Not active while its planets are apart', () => {
    expect(inspectPath('Teth', hiveRates(initialState()))).toEqual([
      'ט Teth · ♃–♂ · Strength',
      'Qi diverted into the outer ring counts +50%',
      'Not active',
    ]);
  });

  it('shows the two ♄ paths, Not active while Kronos is apart from ☉ and ♂', () => {
    const rates = hiveRates(initialState());
    expect(inspectPath('Zain', rates)).toEqual(['ז Zain · ♄–☉ · Lovers', 'A crystal’s factor +0.5', 'Not active']);
    expect(inspectPath('Cheth', rates)).toEqual(['ח Cheth · ♄–♂ · Chariot', 'Qi diverted counts +25% against resistance', 'Not active']);
  });
});

describe('a path letter on the map', () => {
  const flowing = (s: GameState): GameState => ({ ...s, session: { ...s.session, mode: 'flow' } });

  it('inspects its path when clicked, and the Inspector shows the path’s lines', () => {
    const inspected = signal<Inspected | null>(null);
    const props = { dispatch: () => {}, now: () => 0, picked: signal(null), drag: signal(null), inspected, begin: signal(null) };
    const tree = App({ state: signal(flowing(samekh())), ...props });
    const letter = findAll(tree, (n) => n.props['data-path'] === 'Samekh')[0]!;
    (letter.props.onClick as () => void)();
    expect(inspected.value).toBe('Samekh');
    const panel = findAll(App({ state: signal(flowing(samekh())), ...props }), (n) => n.props.class === 'inspector')[0]!;
    expect(findAll(panel, (n) => n.type === 'p').map((n) => String(n.props.children))).toEqual([
      'ס Samekh · ☉–☽ · Temperance',
      'Tide releases ×1.5',
      'Active · ×1',
    ]);
  });
});
