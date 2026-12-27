// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { createHost } from './host';
import { advanceTo, apply, initialState, type GameState } from '../engine/engine';
import { broodOf } from '../engine/ground.test-helper';
import { inspectorText } from './inspector.test-helper';

/**
 * The App drawn through a host on a fake clock, on the first screen of Lilith
 * (seed 0) with a Writing habit (h1), 1,0 a ×4 deposit held from the start
 * (set by hand) and `brood` bees.
 */
function play(brood = 200) {
  let t = 0;
  const seen = apply(apply(advanceTo(initialState(0, 'lilith'), 0), { type: 'seeOpening', at: 0 }), { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 });
  const start: GameState = { ...seen, map: { ...seen.map, cells: { ...seen.map.cells, '1,0': { ...seen.map.cells['1,0']!, yield: 4 } } }, hive: { ...seen.hive, ...broodOf(brood) } };
  const host = createHost(start, t);
  const root = document.createElement('div');
  document.body.append(root);
  const selected = signal<string | null>(null);
  const draw = () =>
    render(<App state={host.state} dispatch={host.dispatch} now={() => t} view={signal<View>('hive')} selected={selected} saves={{ exportText: () => '', importText: () => true, clearSave: () => {} }} />, root);
  draw();
  return {
    host,
    root,
    selected,
    pass(ms: number) {
      t += ms;
      host.frame(t);
      draw();
    },
  };
}

const text = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, ' ').trim();
/** The panel's row of a yield's deposits, and the button on it that raises its best comb. */
const row = (root: Element, yields: 4 | 8) => root.querySelector(`.panel [data-yield="${yields}"]`);
const raise = (root: Element) => row(root, 4)?.querySelector<HTMLButtonElement>('.lever-price.buy') ?? undefined;
const comb = (root: Element, key: string) => root.querySelector(`svg.map [data-cell="${key}"] [data-comb]`);

describe('a comb on screen (spec 04, Combs)', () => {
  it('reads a held deposit’s comb in the Inspector, and raises it from its row in the panel, in tending (spec 09, Honey; #477)', () => {
    const app = play();
    app.selected.value = '1,0';
    app.pass(16);
    expect(inspectorText(app.root)).toContain('Comb · level 0 · honey ×1 · next: 5 workers');
    expect(comb(app.root, '1,0')).toBeNull();
    raise(app.root)!.click();
    app.pass(16);
    expect(app.host.state.value.combs).toEqual({ '1,0': 1 });
    expect(inspectorText(app.root)).toContain('Comb · level 1 · honey ×1.3 · next: 13 workers');
    // Drawn on its cell: its level in bars, its cells holding honey; the deposit's filled corners stay round it (#505).
    const mark = comb(app.root, '1,0')!;
    expect(mark.getAttribute('data-comb')).toBe('1');
    expect(mark.querySelectorAll('.bars line')).toHaveLength(1);
    expect(mark.querySelectorAll('.full')).toHaveLength(3);
    expect(app.root.querySelectorAll('svg.map [data-cell="1,0"] .corner')).toHaveLength(3);
  });

  it('offers it only while a deposit is held, drawn disabled while the hive has too few workers, and not in focus, where the price stays', () => {
    const app = play(4);
    app.selected.value = '1,0';
    app.pass(16);
    // Nothing on the map or its Inspector spends: a comb is raised from the panel alone.
    expect(app.root.querySelector('.inspector-actions')?.textContent).not.toContain('comb');
    expect(raise(app.root)!.disabled).toBe(true);
    expect(text(row(app.root, 4))).toContain('too few');
    // ×8 is on Lilith's ground, and none of it held.
    expect(text(row(app.root, 8))).toBe('Deposits ×8 · none held');
    app.host.dispatch({ type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 25, at: 16 });
    app.pass(16);
    expect(raise(app.root)).toBeUndefined();
    expect(text(row(app.root, 4)?.querySelector('.lever-price'))).toMatch(/^5(?:[+−][\d.]+\/s|too few) workers the next level$/);
  });

  it('names its level among the cell’s marks, for a screen reader', () => {
    const app = play();
    app.host.dispatch({ type: 'raiseComb', cell: '1,0', at: 0 });
    app.pass(16);
    expect(app.root.querySelector('svg.map [data-cell="1,0"]')!.getAttribute('aria-label')).toContain('comb, level 1');
  });
});
