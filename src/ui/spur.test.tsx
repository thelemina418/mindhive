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
const panel = (root: Element) => root.querySelector('[aria-label="Build plan"]');
const adds = (root: Element) => [...(panel(root)?.querySelectorAll('[aria-label="Add to the plan"] button') ?? [])].map((b) => b.getAttribute('aria-label'));

afterEach(() => {
  document.body.innerHTML = '';
});

describe('the spur in the app (spec 07, The kinds)', () => {
  it('is offered by the build plan once ♂ grants it, deploys, engraves itself and names its effect in the Inspector', () => {
    const app = play();
    const send = (action: Action) => {
      app.host.dispatch(action);
      app.pass(16);
    };
    // A first session on ♂ with the plan emptied: the honey is saved, and ♂ reaches level 1 at 30 minutes.
    for (let i = 0; i < 3; i++) send({ type: 'removeFromPlan', index: 0, at: app.at() });
    send({ type: 'beginFocus', habit: 'h1', minutes: 50, at: app.at() });
    app.pass(20 * MIN);
    send({ type: 'endFocus', at: app.at() });
    send({ type: 'dismiss', at: app.at() });
    expect(adds(app.root)).toEqual(['Add comb', 'Add fort']);
    send({ type: 'beginFocus', habit: 'h1', minutes: 50, at: app.at() });
    app.pass(15 * MIN);
    send({ type: 'endFocus', at: app.at() });
    send({ type: 'dismiss', at: app.at() });
    expect(adds(app.root)).toEqual(['Add comb', 'Add fort', 'Add spur']);
    // ♂'s Inspector names the grant.
    app.selected.value = 'Mars';
    app.pass(16);
    expect([...app.root.querySelectorAll('[aria-label="Inspector"] p')].map((p) => text(p))).toContain('Spur · from level 1');
    panel(app.root)!.querySelector<HTMLButtonElement>('button[aria-label="Add spur"]')!.click();
    app.pass(16);
    expect(app.host.state.value.buildPlan.kinds).toEqual(['spur']);
    send({ type: 'beginFocus', habit: 'h1', minutes: 50, at: app.at() });
    app.pass(1000);
    const [site] = Object.keys(app.host.state.value.buildings);
    const mark = app.root.querySelector(`[data-cell="${site}"] [data-building]`)!;
    expect(mark.getAttribute('data-building')).toBe('spur');
    expect(mark.getAttribute('data-engraving')).toBe('spur');
    // A shape of its own, neither comb's nor fort's.
    expect(mark.querySelectorAll('polygon, polyline').length).toBeGreaterThan(0);
    app.selected.value = site!;
    app.pass(16);
    expect([...app.root.querySelectorAll('[aria-label="Inspector"] p')].map((p) => text(p))).toContain('Spur · strike ×1.5 beside');
  });
});
