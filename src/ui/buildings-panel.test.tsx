// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { createHost } from './host';
import { advanceTo, affects, apply, initialState } from '../engine/engine';
import { inspectorText } from './inspector.test-helper';

const MIN = 60_000;

/** The App drawn through a host on a fake clock, on the first screen with a Writing habit (h1). */
function play() {
  let t = 0;
  const seen = apply(apply(advanceTo(initialState(0, 'lilith'), 0), { type: 'seeOpening', at: 0 }), { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 });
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
const panel = (root: Element) => root.querySelector('[aria-label="Buildings"]');
const kinds = (root: Element) => [...(panel(root)?.querySelectorAll('.building-kind') ?? [])].map((b) => text(b));
const kindButton = (root: Element, kind: string) => [...(panel(root)?.querySelectorAll<HTMLButtonElement>('.building-kind') ?? [])].find((b) => text(b)?.startsWith(`${kind} ·`))!;
const armed = (root: Element) => [...(panel(root)?.querySelectorAll('.building-kind[aria-pressed="true"]') ?? [])].map((b) => text(b)?.split(' · ')[0]);
/** The allowance readout, without the allowance point's button beside it. */
const allowanceLine = (root: Element) => text(panel(root)?.querySelector('.allowance .name')?.parentElement);
const cell = (root: Element, key: string) => root.querySelector<SVGGElement>(`svg.map [data-cell="${key}"]`)!;
const marks = (root: Element) => [...root.querySelectorAll('svg.map [data-cell]')].filter((g) => g.querySelector('[data-building]')).map((g) => g.getAttribute('data-cell'));
const siteMarks = (root: Element) => [...root.querySelectorAll('svg.map [data-cell]')].filter((g) => g.querySelector('[data-site]')).map((g) => [g.getAttribute('data-cell'), g.querySelector('[data-site]')!.getAttribute('data-site')]);
const inspector = (root: Element) => inspectorText(root) ?? [];

/** The App in tending after a first focus session of `minutes` with nothing placed, its honey saved. */
function saved(minutes: number) {
  const app = play();
  app.host.dispatch({ type: 'beginFocus', habit: 'h1', minutes, at: 0 });
  app.pass(minutes * MIN);
  app.host.dispatch({ type: 'endFocus', at: minutes * MIN });
  app.host.dispatch({ type: 'dismiss', at: minutes * MIN });
  app.pass(16);
  return app;
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('the buildings panel (spec 04, Placement and sites)', () => {
  it('appears from the first screen, the 160 honey a new game starts with affording a comb: one row a kind held, and the allowance', () => {
    const app = play();
    expect(panel(app.root)).not.toBeNull();
    expect(kinds(app.root)).toEqual(['comb · 150 honey · 1 point', 'fort · 400 honey · 2 points']);
    expect(allowanceLine(app.root)).toBe('Allowance · 0 of 3');
    expect(kindButton(app.root, 'comb').disabled).toBe(false);
    // In focus every kind is drawn disabled: placement waits for tending.
    app.host.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 50, at: 0 });
    app.pass(16);
    expect(kindButton(app.root, 'comb').disabled).toBe(true);
  });

  it('arms a kind with a click, places it on each cell clicked while armed, and disarms on a second click', () => {
    const app = saved(15);
    kindButton(app.root, 'comb').click();
    app.pass(16);
    expect(armed(app.root)).toEqual(['comb']);
    cell(app.root, '1,0').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    app.pass(16);
    // Held ground the hive can pay for: it stands at once.
    expect(app.host.state.value.buildings).toEqual({ '1,0': 'comb' });
    expect(armed(app.root)).toEqual(['comb']);
    // Still armed: the shell's ground takes a site.
    cell(app.root, '9,0').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    app.pass(16);
    expect(app.host.state.value.sites).toEqual({ '9,0': 'comb' });
    expect(siteMarks(app.root)).toEqual([['9,0', 'comb']]);
    kindButton(app.root, 'comb').click();
    app.pass(16);
    expect(armed(app.root)).toEqual([]);
    cell(app.root, '0,1').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    app.pass(16);
    expect(Object.keys(app.host.state.value.buildings)).toEqual(['1,0']);
  });

  it('disarms on Esc, and on a click on a cell that won’t take the kind, which it inspects', async () => {
    const app = saved(15);
    kindButton(app.root, 'fort').click();
    app.pass(16);
    // Esc is listened for once the frame's effects have run.
    await new Promise((resolve) => setTimeout(resolve, 50));
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    app.pass(16);
    expect(armed(app.root)).toEqual([]);
    kindButton(app.root, 'fort').click();
    app.pass(16);
    cell(app.root, '0,0').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    app.pass(16);
    expect(armed(app.root)).toEqual([]);
    expect(app.host.state.value.buildings).toEqual({});
    expect(app.selected.value).toBe('0,0');
  });

  it('previews what the armed kind would act on from the pointed cell (#302)', () => {
    const app = saved(15);
    const related = () => [...app.root.querySelectorAll('svg.map .related [data-related]')].map((g) => g.getAttribute('data-related')).sort();
    kindButton(app.root, 'fort').click();
    app.pass(16);
    cell(app.root, '1,0').dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse', bubbles: false }));
    app.pass(16);
    const would = affects(app.host.state.value, 'fort', '1,0').sort();
    expect(would.length).toBeGreaterThan(0);
    expect(related()).toEqual(would);
    // Disarmed, the same cell marks what stands on it: nothing.
    kindButton(app.root, 'fort').click();
    app.pass(16);
    expect(related()).toEqual([]);
  });

  it('draws a site faint and reads it in the Inspector: its kind and costs, and why it waits, with Move and Take down', () => {
    const app = saved(15);
    app.host.dispatch({ type: 'place', kind: 'fort', cell: '9,0', at: 15 * MIN });
    app.selected.value = '9,0';
    app.pass(16);
    expect(siteMarks(app.root)).toEqual([['9,0', 'fort']]);
    expect(marks(app.root)).toEqual([]);
    expect(inspector(app.root).slice(1, 3)).toEqual(['Site · fort · 400 honey · 2 points', 'Waits for · its ground']);
    const actions = [...app.root.querySelectorAll('[aria-label="Inspector"] button')].map((b) => text(b));
    expect(actions).toEqual(['Rally here', 'Move', 'Take down']);
  });

  it('shows a raised comb’s mark on its cell, rising, and its line in the Inspector', () => {
    const app = play();
    // The first comb's 150 of the 160 honey stand it at once; the second waits as a site for 150 more.
    app.host.dispatch({ type: 'place', kind: 'comb', cell: '1,-1', at: 0 });
    app.host.dispatch({ type: 'place', kind: 'comb', cell: '1,0', at: 0 });
    app.host.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 50, at: 0 });
    app.pass(16);
    expect(marks(app.root)).toEqual(['1,-1']);
    expect(siteMarks(app.root)).toEqual([['1,0', 'comb']]);
    for (let m = 0; m < 50 && app.host.state.value.buildings['1,0'] === undefined; m++) app.pass(MIN);
    expect(marks(app.root).sort()).toEqual(['1,-1', '1,0']);
    const mark = app.root.querySelector('[data-cell="1,0"] [data-building]')!;
    expect(mark.getAttribute('data-building')).toBe('comb');
    expect(mark.getAttribute('data-rising')).toBe('comb');
    // Drawn again two seconds on, it has risen and stands.
    app.pass(2000);
    expect(app.root.querySelector('[data-cell="1,0"] [data-building]')?.getAttribute('data-rising')).toBeNull();
    app.selected.value = '1,0';
    app.pass(16);
    expect(inspector(app.root)).toContain('Building · Comb · ×3 honey · +2 workers');
  });

  it('shows a raised fort’s mark, its own shape, rising, and its line in the Inspector: it does nothing now, and the cell has no hold row', () => {
    const app = play();
    // 0,1, held from the start, waits as a site until the fort's 400 honey is made.
    app.host.dispatch({ type: 'place', kind: 'fort', cell: '0,1', at: 0 });
    app.host.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 50, at: 0 });
    for (let m = 0; m < 50 && app.host.state.value.buildings['0,1'] === undefined; m++) app.pass(MIN);
    const mark = app.root.querySelector('[data-cell="0,1"] [data-building]')!;
    expect(mark.getAttribute('data-building')).toBe('fort');
    expect(mark.getAttribute('data-rising')).toBe('fort');
    // A shape of its own, no comb's.
    const shape = (kind: string) => [...app.root.querySelectorAll(`[data-building="${kind}"] polygon`)].map((p) => p.getAttribute('points'));
    expect(shape('fort').length).toBeGreaterThan(0);
    expect(shape('fort').filter((p) => shape('comb').includes(p))).toEqual([]);
    app.selected.value = '0,1';
    app.pass(16);
    const lines = inspector(app.root);
    expect(lines).toContain('Building · Fort · no effect');
    expect(lines.find((l) => l?.startsWith('Hold · '))).toBeUndefined();
  });
});
