// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { createHost } from './host';
import { advanceTo, apply, initialState } from '../engine/engine';

const MIN = 60_000;

/** The App drawn through a host on a fake clock, on the first screen with a Writing habit (h1). */
function play() {
  let t = 0;
  const seen = apply(apply(advanceTo(initialState(), 0), { type: 'seeOpening', at: 0 }), { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 });
  const host = createHost(seen, t);
  const root = document.createElement('div');
  document.body.append(root);
  const selected = signal<string | null>(null);
  const draw = () =>
    render(
      <App
        state={host.state}
        dispatch={host.dispatch}
        now={() => t}
        view={signal<View>('hive')}
        selected={selected}
        saves={{ exportText: () => '', importText: () => true, clearSave: () => {} }}
      />,
      root,
    );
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
const panel = (root: Element) => root.querySelector('[aria-label="Build plan"]');
const kinds = (root: Element) => [...(panel(root)?.querySelectorAll('li') ?? [])].map((li) => text(li));
const next = (root: Element) => [...(panel(root)?.querySelectorAll('li') ?? [])].findIndex((li) => li.getAttribute('aria-current') === 'step');
const allowanceLine = (root: Element) => text(panel(root)?.querySelector('.allowance'));
const marks = (root: Element) => [...root.querySelectorAll('svg.map [data-cell]')].filter((g) => g.querySelector('[data-building]')).map((g) => g.getAttribute('data-cell'));

afterEach(() => {
  document.body.innerHTML = '';
});

describe('the build plan panel (spec 04, UI)', () => {
  it('appears once the first building can be afforded, read-only, its next kind marked', () => {
    const app = play();
    app.host.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 50, at: 0 });
    app.pass(5 * MIN);
    expect(panel(app.root)).toBeNull();
    // 150 honey comes a little after six minutes; the frame that crosses it deploys the comb at once.
    app.pass(MIN + 15_000);
    expect(panel(app.root)).not.toBeNull();
    expect(kinds(app.root)).toEqual(['comb · 150 honey · 1 point', 'fort · 400 honey · 2 points', 'comb · 150 honey · 1 point']);
    expect(next(app.root)).toBe(1);
    expect(allowanceLine(app.root)).toBe('Allowance · 1 of 3');
    expect(panel(app.root)?.querySelectorAll('button')).toHaveLength(0);
  });

  it('shows a deployed comb’s mark on its cell, engraving itself, and its line in the Inspector', () => {
    const app = play();
    app.host.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 50, at: 0 });
    app.pass(5 * MIN);
    expect(marks(app.root)).toEqual([]);
    app.pass(2 * MIN);
    const [site] = Object.keys(app.host.state.value.buildings);
    expect(marks(app.root)).toEqual([site]);
    const mark = app.root.querySelector(`[data-cell="${site}"] [data-building]`)!;
    expect(mark.getAttribute('data-building')).toBe('comb');
    expect(mark.getAttribute('data-engraving')).toBe('comb');
    // Drawn again two seconds on, the engraving is done and it stands.
    app.pass(2000);
    expect(app.root.querySelector(`[data-cell="${site}"] [data-building]`)?.getAttribute('data-engraving')).toBeNull();
    app.selected.value = site!;
    app.pass(16);
    expect([...app.root.querySelectorAll('[aria-label="Inspector"] p')].map((p) => text(p))).toContain('Comb · ×3 honey · +2 workers');
  });
});
