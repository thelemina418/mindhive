// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { acted } from '../engine/cadence.test-helper';
import { lastCell } from '../engine/ground.test-helper';
import { advanceTo, HEART, type Action, type GameState, type ShellId } from '../engine/engine';

/**
 * The App drawn once for `seed`, the Opening seen, and kept on the page: each
 * `act` applies actions through `acted` and draws the same App again, as a
 * tab does.
 */
function page(seed: GameState) {
  const begun = advanceTo(seed, 0);
  const state = signal(acted(begun, { type: 'seeOpening', at: 0 }));
  const selected = signal<string | null>(null);
  const root = document.createElement('div');
  document.body.append(root);
  const draw = () =>
    render(
      <App state={state} dispatch={() => {}} now={() => 0} view={signal<View>('hive')} selected={selected} saves={{ exportText: () => '', importText: () => true, clearSave: () => {} }} />,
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
