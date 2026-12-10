// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { createHost } from './host';
import { advanceTo, apply, initialState, type Action } from '../engine/engine';

const MIN = 60_000;

/** The App drawn through a host on a fake clock, on the first screen with a Running habit on ♂ (h1). */
function play() {
  let t = 0;
  const seen = apply(apply(advanceTo(initialState(), 0), { type: 'seeOpening', at: 0 }), { type: 'createHabit', name: 'Running', planet: 'Mars', at: 0 });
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
const panel = (root: Element) => root.querySelector('[aria-label="Buildings"]');
const kinds = (root: Element) => [...(panel(root)?.querySelectorAll('.building-kind') ?? [])].map((b) => text(b)?.split(' · ')[0]);
const arm = (root: Element, kind: string) => [...panel(root)!.querySelectorAll<HTMLButtonElement>('.building-kind')].find((b) => text(b)?.startsWith(`${kind} ·`))!.click();
const clickCell = (root: Element, key: string) => root.querySelector(`svg.map [data-cell="${key}"]`)!.dispatchEvent(new MouseEvent('click', { bubbles: true }));

afterEach(() => {
  document.body.innerHTML = '';
});

describe('the spur in the app (spec 07, The kinds)', () => {
  it('is offered by the buildings panel once ♂ grants it, is placed, rises and names its effect in the Inspector', () => {
    const app = play();
    const send = (action: Action) => {
      app.host.dispatch(action);
      app.pass(16);
    };
    // A first session on ♂ with nothing placed: the honey is saved, and ♂ reaches level 1 at 30 minutes.
    send({ type: 'beginFocus', habit: 'h1', minutes: 50, at: app.at() });
    app.pass(20 * MIN);
    send({ type: 'endFocus', at: app.at() });
    send({ type: 'dismiss', at: app.at() });
    expect(kinds(app.root)).toEqual(['comb', 'fort']);
    send({ type: 'beginFocus', habit: 'h1', minutes: 50, at: app.at() });
    app.pass(15 * MIN);
    send({ type: 'endFocus', at: app.at() });
    send({ type: 'dismiss', at: app.at() });
    expect(kinds(app.root)).toEqual(['comb', 'fort', 'spur']);
    // ♂'s Inspector names the grant.
    app.selected.value = 'Mars';
    app.pass(16);
    expect([...app.root.querySelectorAll('[aria-label="Inspector"] p')].map((p) => text(p))).toContain('Spur · from level 1');
    // Placed on held ground the saved honey pays for: it stands at once.
    arm(app.root, 'spur');
    app.pass(16);
    clickCell(app.root, '0,1');
    app.pass(16);
    expect(app.host.state.value.buildings).toEqual({ '0,1': 'spur' });
    const site = '0,1';
    const mark = app.root.querySelector(`[data-cell="${site}"] [data-building]`)!;
    expect(mark.getAttribute('data-building')).toBe('spur');
    expect(mark.getAttribute('data-rising')).toBe('spur');
    // A shape of its own, neither comb's nor fort's.
    expect(mark.querySelectorAll('polygon, polyline').length).toBeGreaterThan(0);
    app.selected.value = site;
    app.pass(16);
    expect([...app.root.querySelectorAll('[aria-label="Inspector"] p')].map((p) => text(p))).toContain('Spur · strike ×1.5 beside');
  });
});
