// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { createHost } from './host';
import { advanceTo, apply, initialState, type Action, type GameState } from '../engine/engine';
import { inspectorText } from './inspector.test-helper';

const MIN = 60_000;

/**
 * A new game with its held cell 1,0 a ×4 deposit, set by hand: a new game's hive takes no ground in the
 * sessions this plays (#340, until #341), so it never holds a deposit through play.
 */
function withDeposit(): GameState {
  const s = initialState();
  return { ...s, map: { ...s.map, cells: { ...s.map.cells, '1,0': { ...s.map.cells['1,0']!, yield: 4 } } } };
}

/** The App drawn through a host on a fake clock, on the first screen with a Drawing habit on ♀ (h1), on `withDeposit`'s ground. */
function play() {
  let t = 0;
  const seen = apply(apply(advanceTo(withDeposit(), 0), { type: 'seeOpening', at: 0 }), { type: 'createHabit', name: 'Drawing', planet: 'Venus', at: 0 });
  const host = createHost(seen, t);
  const root = document.createElement('div');
  document.body.append(root);
  const selected = signal<string | null>(null);
  const draw = () =>
    render(
      <App state={host.state} dispatch={host.dispatch} now={() => t} view={signal<View>('hive')} selected={selected} saves={{ exportText: () => '', importText: () => true, clearSave: () => {} }} />,
      root,
    );
  draw();
  return {
    host,
    root,
    selected,
    at: () => t,
    pass(ms: number) {
      t += ms;
      host.frame(t);
      draw();
    },
  };
}

const text = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, ' ').trim();
const panel = (root: Element) => root.querySelector('[aria-label="Build"]');
const kinds = (root: Element) => [...(panel(root)?.querySelectorAll('.building-kind') ?? [])].map((b) => text(b)?.split(' · ')[0]);
const arm = (root: Element, kind: string) => [...panel(root)!.querySelectorAll<HTMLButtonElement>('.building-kind')].find((b) => text(b)?.startsWith(`${kind} ·`))!.click();
const clickCell = (root: Element, key: string) => root.querySelector(`svg.map [data-cell="${key}"]`)!.dispatchEvent(new MouseEvent('click', { bubbles: true }));

afterEach(() => {
  document.body.innerHTML = '';
});

describe('the nectary in the app (spec 07, The kinds)', () => {
  it('is offered by the buildings panel once ♀ grants it, is placed off the deposits, rises and names its effect in the Inspector', () => {
    const app = play();
    const send = (action: Action) => {
      app.host.dispatch(action);
      app.pass(16);
    };
    const session = (minutes: number) => {
      send({ type: 'beginFocus', habit: 'h1', minutes: 50, at: app.at() });
      app.pass(minutes * MIN);
      send({ type: 'endFocus', at: app.at() });
      send({ type: 'dismiss', at: app.at() });
    };
    // Sessions on ♀ with nothing placed: the honey is saved, and ♀ reaches level 2 at an hour and a half.
    session(45);
    session(40);
    expect(kinds(app.root)).toEqual(['nursery', 'lodge', 'armoury', 'comb']);
    session(10);
    expect(kinds(app.root)).toEqual(['nursery', 'lodge', 'armoury', 'comb', 'nectary']);
    // ♀'s Inspector names the grant.
    app.selected.value = 'Venus';
    app.pass(16);
    expect((inspectorText(app.root) ?? [])).toContain('Granted · nectary from level 2');
    // A deposit won't take it, and disarms it; held plain ground stands it at once, on the allowance's point.
    const cells = app.host.state.value.map.cells;
    const deposit = Object.keys(cells).find((k) => cells[k]!.side === 'hive' && cells[k]!.yield > 1)!;
    const site = Object.keys(cells).find((k) => k !== '0,0' && cells[k]!.side === 'hive' && cells[k]!.yield === 1)!;
    arm(app.root, 'nectary');
    app.pass(16);
    clickCell(app.root, deposit);
    app.pass(16);
    expect(app.host.state.value.buildings).toEqual({});
    arm(app.root, 'nectary');
    app.pass(16);
    clickCell(app.root, site);
    app.pass(16);
    expect(app.host.state.value.buildings).toEqual({ [site]: 'nectary' });
    const mark = app.root.querySelector(`[data-cell="${site}"] [data-building]`)!;
    expect(mark.getAttribute('data-building')).toBe('nectary');
    expect(mark.getAttribute('data-rising')).toBe('nectary');
    expect(app.host.state.value.map.cells[site]!.yield).toBe(1);
    expect(mark.querySelectorAll('path').length).toBeGreaterThan(0);
    // A nectary has one level: one bar under its mark.
    expect(mark.querySelector('[data-bars]')!.getAttribute('data-bars')).toBe('1');
    app.selected.value = site;
    app.pass(16);
    expect((inspectorText(app.root) ?? [])[0]).toMatch(/^Nectary · the hive’s · depth \d+/);
    expect((inspectorText(app.root) ?? [])).toContain('Gives · ×1.5 honey on deposits beside');
  });
});
