// @vitest-environment happy-dom
/**
 * A qliphah's marks at full strength (#100): the map's markup in a real
 * (happy-dom) document, each mark's drawn opacity read through every rule of
 * the stylesheets that matches it or one of its ancestors.
 */
import { describe, expect, it } from 'vitest';
import { render } from 'preact-render-to-string';
import { signal } from '@preact/signals';
import { App } from './App';
import { advance, apply, initialState, keyOf, type Action, type CellState, type GameState, type Hex } from '../engine/engine';
import { startFocus } from '../engine/focus.test-helper';
import { cssRules } from './css.test-helper';

const run = (s: GameState, ...actions: Action[]): GameState => actions.reduce(apply, s);
const A: Hex = { q: 1, r: 0 };
const B: Hex = { q: 2, r: 0 };
/** A ring-1 qliphah beside A (Luna), targeted, so it shows its resistance. */
const BESIDE_A: Hex = { q: 1, r: -1 };
const K = keyOf(BESIDE_A);
type Sealed = Extract<CellState, { kind: 'sealed' }>;

/** Sol and Luna placed, the qliphah beside Luna targeted and Earth-locked, 2000 s into a focus session. */
function focusing(): GameState {
  const s = advance(
    startFocus(run(initialState(), { type: 'place', variety: 'Sol', cell: B, at: 0 }, { type: 'place', variety: 'Luna', cell: A, at: 0 }, { type: 'target', cell: BESIDE_A, at: 0 }), 0, 90),
    2000,
    'focus',
  );
  return { ...s, hive: { ...s.hive, cells: { ...s.hive.cells, [K]: { ...(s.hive.cells[K] as Sealed), lock: 'Earth' } } } };
}

/** The map, mounted as a document. */
function mount(s: GameState): Document {
  document.body.innerHTML = render(
    <App state={signal(s)} dispatch={() => {}} now={() => 0} picked={signal(null)} drag={signal(null)} inspected={signal(null)} begin={signal(null)} />,
  );
  return document;
}

/** The opacity an element is drawn at: its own and every ancestor's, each the lowest any matching rule declares. */
function drawnOpacity(el: Element): number {
  const rules = cssRules()
    .filter((r) => !r.media)
    .flatMap((r) => {
      const m = r.body.match(/(?:^|[;\s])opacity\s*:\s*([\d.]+)/);
      return m ? r.sel.split(/,(?![^(]*\))/).map((sel) => ({ sel: sel.trim(), opacity: Number(m[1]) })) : [];
    });
  let product = 1;
  for (let e: Element | null = el; e; e = e.parentElement) {
    const own = rules.filter((r) => e!.matches(r.sel)).map((r) => r.opacity);
    const attr = e.getAttribute('opacity');
    product *= Math.min(1, ...own, ...(attr ? [Number(attr)] : []));
  }
  return product;
}

describe('a qliphah’s marks (#100)', () => {
  const doc = mount(focusing());
  const cell = doc.querySelector(`g[data-cell="${K}"]`)!;

  it('draws its broken outline, its lock and its resistance at full strength', () => {
    for (const sel of ['.outline', '.lock', '.resistance']) {
      const mark = cell.querySelector(sel);
      expect(mark, sel).not.toBeNull();
      expect(drawnOpacity(mark!), sel).toBe(1);
    }
  });

  it('keeps the hatching faint', () => {
    expect(drawnOpacity(cell.querySelector('.hatch')!)).toBeLessThan(0.5);
  });
});
