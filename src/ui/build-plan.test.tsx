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
const kinds = (root: Element) => [...(panel(root)?.querySelectorAll('li .plan-readout') ?? [])].map((li) => text(li));
const controls = (root: Element) => [...(panel(root)?.querySelectorAll('button') ?? [])].map((b) => [b.getAttribute('aria-label'), (b as HTMLButtonElement).disabled] as const);
const click = (root: Element, label: string) => panel(root)!.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!.click();
const next = (root: Element) => [...(panel(root)?.querySelectorAll('li') ?? [])].findIndex((li) => li.getAttribute('aria-current') === 'step');
const allowanceLine = (root: Element) => text(panel(root)?.querySelector('.allowance'));
const marks = (root: Element) => [...root.querySelectorAll('svg.map [data-cell]')].filter((g) => g.querySelector('[data-building]')).map((g) => g.getAttribute('data-cell'));

afterEach(() => {
  document.body.innerHTML = '';
});

describe('the build plan panel (spec 04, UI)', () => {
  it('appears once the first building can be afforded, its next kind marked', () => {
    const app = play();
    app.host.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 50, at: 0 });
    app.pass(3.5 * MIN);
    expect(panel(app.root)).toBeNull();
    // 150 honey comes at about four minutes; the frame that crosses it deploys the comb at once.
    app.pass(MIN);
    expect(panel(app.root)).not.toBeNull();
    expect(kinds(app.root)).toEqual(['comb · 150 honey · 1 point', 'fort · 400 honey · 2 points', 'comb · 150 honey · 1 point']);
    expect(next(app.root)).toBe(1);
    expect(allowanceLine(app.root)).toBe('Allowance · 1 of 3');
  });

  it('edits the plan in tending, its controls disabled in focus', () => {
    const app = play();
    app.host.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 50, at: 0 });
    // The comb has deployed by 6 minutes and the fort waits on its honey, so the mark is on the fort.
    app.pass(6 * MIN);
    // In focus every control is drawn disabled.
    expect(controls(app.root).length).toBeGreaterThan(0);
    expect(controls(app.root).filter(([, disabled]) => !disabled)).toEqual([]);
    app.host.dispatch({ type: 'endFocus', at: 6 * MIN });
    app.host.dispatch({ type: 'dismiss', at: 6 * MIN });
    app.pass(16);
    // In tending each asks `permits`: the first kind can't go earlier, nor the last later.
    expect(controls(app.root).filter(([, disabled]) => disabled)).toEqual([
      ['Move comb, 1st, earlier', true],
      ['Move comb, 3rd, later', true],
    ]);
    click(app.root, 'Add fort');
    app.pass(16);
    expect(kinds(app.root)).toEqual(['comb · 150 honey · 1 point', 'fort · 400 honey · 2 points', 'comb · 150 honey · 1 point', 'fort · 400 honey · 2 points']);
    // Removing the first comb keeps the mark on the fort it pointed at.
    click(app.root, 'Remove comb, 1st');
    app.pass(16);
    expect(kinds(app.root).map((k) => k?.split(' · ')[0])).toEqual(['fort', 'comb', 'fort']);
    expect(next(app.root)).toBe(0);
    click(app.root, 'Move fort, 1st, later');
    app.pass(16);
    expect(kinds(app.root).map((k) => k?.split(' · ')[0])).toEqual(['comb', 'fort', 'fort']);
    expect(next(app.root)).toBe(1);
    click(app.root, 'Move fort, 3rd, earlier');
    app.pass(16);
    expect(kinds(app.root).map((k) => k?.split(' · ')[0])).toEqual(['comb', 'fort', 'fort']);
    expect(next(app.root)).toBe(2);
  });

  it('shows a deployed comb’s mark on its cell, engraving itself, and its line in the Inspector', () => {
    const app = play();
    app.host.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 50, at: 0 });
    app.pass(3.5 * MIN);
    expect(marks(app.root)).toEqual([]);
    app.pass(MIN);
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

  it('shows a deployed fort’s mark, its own shape, engraving itself, and its line and recovery in the Inspector', () => {
    const app = play();
    app.host.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 50, at: 0 });
    const fort = () => Object.keys(app.host.state.value.buildings).find((k) => app.host.state.value.buildings[k] === 'fort');
    for (let m = 0; m < 50 && fort() === undefined; m++) app.pass(MIN);
    const site = fort()!;
    const mark = app.root.querySelector(`[data-cell="${site}"] [data-building]`)!;
    expect(mark.getAttribute('data-building')).toBe('fort');
    expect(mark.getAttribute('data-engraving')).toBe('fort');
    // A shape of its own, no comb's.
    const shape = (kind: string) => [...app.root.querySelectorAll(`[data-building="${kind}"] polygon`)].map((p) => p.getAttribute('points'));
    expect(shape('fort').length).toBeGreaterThan(0);
    expect(shape('fort').filter((p) => shape('comb').includes(p))).toEqual([]);
    app.selected.value = site;
    app.pass(16);
    const lines = [...app.root.querySelectorAll('[aria-label="Inspector"] p')].map((p) => text(p));
    expect(lines).toContain('Fort · recovers ×4 here and beside');
    expect(lines.find((l) => l?.startsWith('Hold '))).toMatch(/· recovers [\d.]+\/s · fort ×4$/);
  });
});
