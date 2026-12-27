// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { acted } from '../engine/cadence.test-helper';
import { lastCell } from '../engine/ground.test-helper';
import { advanceTo, HEART, HEKATE_LINES, initialState, type Action, type GameState, type HekateTable, type ShellId } from '../engine/engine';

/**
 * The App drawn once for `seed`, the Opening seen, and kept on the page: each
 * `act` applies actions through `acted` and draws the same App again, as a
 * tab does, so what the page has disclosed is kept between draws. `opening`
 * draws the Opening first and leaves it on the page, as a new game does;
 * `hekate` names Hekate's lines.
 */
function page(seed: GameState, { opening = false, hekate }: { opening?: boolean; hekate?: HekateTable } = {}) {
  const begun = advanceTo(seed, 0);
  const state = signal(opening ? begun : acted(begun, { type: 'seeOpening', at: 0 }));
  const selected = signal<string | null>(null);
  const root = document.createElement('div');
  document.body.append(root);
  const draw = () =>
    render(
      <App state={state} dispatch={() => {}} now={() => 0} view={signal<View>('hive')} selected={selected} saves={{ exportText: () => '', importText: () => true, clearSave: () => {} }} hekate={hekate} />,
      root,
    );
  draw();
  return {
    root,
    selected,
    draw,
    state,
    act(...actions: Action[]) {
      state.value = acted(state.value, ...actions);
      draw();
    },
  };
}

const text = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, ' ').trim() ?? '';

afterEach(() => {
  document.body.innerHTML = '';
});

/** Every word of wax the screen holds, the Inspector's on each cell included. */
function waxOnScreen(p: ReturnType<typeof page>, cells: readonly string[]): string[] {
  const found: string[] = [];
  // Tags read as spaces, so words in neighbouring elements stay two.
  const look = () => found.push(...(p.root.innerHTML.replace(/<[^>]+>/g, ' ').match(/\b(wax|husks?|unrest|walls?|chandlery)\b/gi) ?? []));
  look();
  for (const cell of cells) {
    p.selected.value = cell;
    p.draw();
    look();
  }
  return found;
}

describe('nothing of wax on Propylaia (philosophy, Disclosure; #346)', () => {
  const onShell = (shell: ShellId) => page(lastCell(shell));

  it('shows no wax section, unrest or walls on a grown hive on Propylaia', () => {
    const p = onShell('propylaia');
    expect(waxOnScreen(p, [HEART, '1,0', '2,0'])).toEqual([]);
  });

  it('shows them on Lilith, the first shell whose heart sends surges', () => {
    const p = onShell('lilith');
    const words = waxOnScreen(p, []).map((w) => w.toLowerCase());
    expect(p.root.querySelector('.watch [data-slot="unrest"]')).not.toBeNull();
    expect(p.root.querySelector('[data-building="chandlery"]')).not.toBeNull();
    expect(words).toEqual(expect.arrayContaining(['wax', 'unrest']));
  });
});

const inspector = (root: Element) => root.querySelector('[aria-label="Inspector"]');
const hekate = (root: Element) => [...root.querySelectorAll('[aria-label="Hekate"] p')].map(text);
const LINES = { threshold: 'The gate is open.', wax: 'The shell sends husks.' };
/** A new game on Lilith, the first shell whose heart sends husks. */
const onLilith = () => acted(advanceTo(initialState(5, 'lilith'), 0), { type: 'seeOpening', at: 0 });

describe('Hekate’s lines (ADR 0020; spec 06, Propylaia and Hekate; #346)', () => {
  it('ships with the table empty, so a new game shows none', () => {
    expect(HEKATE_LINES).toEqual({});
    const p = page(initialState(5), { opening: true });
    p.act({ type: 'seeOpening', at: 0 });
    expect(p.root.querySelector('[aria-label="Hekate"]')).toBeNull();
    expect(inspector(p.root)?.getAttribute('data-rest')).toBe('true');
  });

  it('shows each line once, in the Inspector’s block while no cell is inspected, from when its thing is met until the next focus session begins', () => {
    const p = page(initialState(5), { opening: true, hekate: LINES });
    p.act({ type: 'seeOpening', at: 0 });
    // A new game's first screen: the threshold is met.
    expect(hekate(p.root)).toEqual(['The gate is open.']);
    expect(inspector(p.root)).toBeNull();
    // A cell selected takes the strip; the lines wait under it.
    p.selected.value = HEART;
    p.draw();
    expect(hekate(p.root)).toEqual([]);
    expect(inspector(p.root)).not.toBeNull();
    p.selected.value = null;
    p.draw();
    expect(hekate(p.root)).toHaveLength(1);
    // A focus session begins: they are heard, and never shown again.
    p.act({ type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: 0 });
    expect(hekate(p.root)).toEqual([]);
    p.act({ type: 'endFocus', at: 60_000 }, { type: 'dismiss', at: 60_000 });
    expect(hekate(p.root)).toEqual([]);
    // Lilith attacked, set by hand: the wax is met.
    p.state.value = onLilith();
    p.draw();
    expect(hekate(p.root)).toEqual(['The shell sends husks.']);
  });

  it('shows no line for what was already there when the page opened on a save', () => {
    const p = page(initialState(5, 'lilith'), { hekate: LINES });
    expect(hekate(p.root)).toEqual([]);
  });
});
