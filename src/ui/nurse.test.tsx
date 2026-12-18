// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { createHost } from './host';
import { advanceTo, apply, bees, HEART, initialState, room, type Action } from '../engine/engine';
import { inspectorText } from './inspector.test-helper';

const MIN = 60_000;

/**
 * The App drawn through a host on a fake clock, on the first screen with a
 * Study habit on ♃ (h1), on Lilith.
 */
function play() {
  let t = 0;
  const seen = apply(apply(advanceTo(initialState(0, 'lilith'), 0), { type: 'seeOpening', at: 0 }), { type: 'createHabit', name: 'Study', planet: 'Jupiter', at: 0 });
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
const orders = (root: Element) => root.querySelector('[aria-label="Orders"]')!;
const readouts = (root: Element) => [...orders(root).querySelectorAll('.order')].map((p) => text(p));
const control = (root: Element, name: string) => orders(root).querySelector<HTMLButtonElement>(`button[aria-label="${name}"]`);
const allowanceLine = (root: Element) => text(root.querySelector('[aria-label="Buildings"] .allowance .name')?.parentElement);

/** Every trace of the nurses on screen: their rows and controls in the orders, the ledger's count, the Heart's, and their marks. */
function nurseTraces(app: ReturnType<typeof play>): string[] {
  const root = app.root;
  app.selected.value = HEART;
  app.pass(16);
  return [
    ...readouts(root).filter((r): r is string => /nurse/i.test(r ?? '')),
    ...['Fewer nurses', 'More nurses', 'Hatch fewer nurses', 'Hatch more nurses'].filter((name) => control(root, name) !== null),
    ...(orders(root).querySelector('[aria-label="New bees"]') ? ['New bees'] : []),
    ...(/nurse/.test(text(root.querySelector('.ledgers')) ?? '') ? ['ledger'] : []),
    ...(inspectorText(root) ?? []).filter((line) => /nurse/i.test(line)),
    ...(root.querySelector('.bee.nurse') ? ['marks'] : []),
  ];
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('the nurses before a nursery stands (spec 02, The tended hive; spec 07, The kinds)', () => {
  it('grants allowance +1 at ♃’s level 3, and shows no nurses while the hive has no room for one', () => {
    const app = play();
    const send = (action: Action) => {
      app.host.dispatch(action);
      app.pass(16);
    };
    const session = (minutes: number) => {
      send({ type: 'beginFocus', habit: 'h1', minutes: 180, at: app.at() });
      app.pass(minutes * MIN);
      send({ type: 'endFocus', at: app.at() });
      send({ type: 'dismiss', at: app.at() });
    };
    // ♃ reaches level 3 at three hours.
    session(170);
    expect(allowanceLine(app.root)).toMatch(/^Allowance · 0 of 1/);
    app.selected.value = 'Jupiter';
    app.pass(16);
    expect(inspectorText(app.root) ?? []).toContain('Next · level 3 · allowance +1');
    expect(nurseTraces(app)).toEqual([]);
    session(10);
    app.selected.value = 'Jupiter';
    app.pass(16);
    expect(inspectorText(app.root) ?? []).toContain('Allowance · +1 · from level 3');
    expect(allowanceLine(app.root)).toMatch(/^Allowance · 0 of 2/);
    // No nursery stands (#342): the hive has room for no nurse, so none hatch and their rows stay hidden.
    expect(room(app.host.state.value).nurses).toBe(0);
    expect(bees(app.host.state.value).nurses).toBe(0);
    expect(nurseTraces(app)).toEqual([]);
  });
});
