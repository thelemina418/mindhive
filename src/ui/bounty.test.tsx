// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { createHost } from './host';
import { advanceTo, apply, heartOf, initialState, mapCells, shellById, type Action, type Cell, type GameState } from '../engine/engine';
import { D } from '../engine/num';
import { crafted } from '../engine/ground.test-helper';

const MIN = 60_000;
const LILITH = shellById('lilith');

/** Lilith (seed 5) with the hive holding every cell but her heart, struck down to a hold of 1: she falls in the first second of play. */
const lastCell = (): GameState => {
  const heart = heartOf(LILITH);
  const cells: Record<string, Partial<Cell>> = Object.fromEntries(mapCells(LILITH).map(({ key }) => [key, key === heart ? { hold: D(1) } : { side: 'hive', yield: 1 }]));
  return crafted(cells, 400);
};

/** The App drawn through a host on a fake clock, from `state` with the Opening seen and a Writing habit (h1). */
function play(state: GameState) {
  let t = 0;
  const steps: Action[] = [
    { type: 'seeOpening', at: 0 },
    { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 },
  ];
  const host = createHost(steps.reduce(apply, advanceTo(state, 0)), t);
  const root = document.createElement('div');
  document.body.append(root);
  const draw = () =>
    render(
      <App
        state={host.state}
        dispatch={host.dispatch}
        now={() => t}
        view={signal<View>('hive')}
        selected={signal<string | null>(null)}
        saves={{ exportText: () => '', importText: () => true, clearSave: () => {} }}
      />,
      root,
    );
  draw();
  return {
    root,
    /** A focus session of `minutes` played and ended, its report shown. */
    session(minutes: number) {
      host.dispatch({ type: 'beginFocus', habit: 'h1', minutes, at: t });
      this.pass(minutes * MIN);
      host.dispatch({ type: 'endFocus', at: t });
      this.pass(16);
    },
    pass(ms: number) {
      t += ms;
      host.frame(t);
      draw();
    },
  };
}

const text = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, ' ').trim();
const ledger = (root: Element) => [...root.querySelectorAll('.ledger')].map((p) => text(p));
const report = (root: Element) => [...root.querySelectorAll('.report-line')].map((p) => text(p));

afterEach(() => {
  document.body.innerHTML = '';
});

describe('a fall on screen (spec 06, Defeat and bounty)', () => {
  it('shows no royal jelly on a fresh game’s ledger', () => {
    const app = play(initialState(5));
    expect(ledger(app.root).some((l) => l?.startsWith('Royal jelly'))).toBe(false);
    app.session(10);
    expect(ledger(app.root).some((l) => l?.startsWith('Royal jelly'))).toBe(false);
  });

  it('reports the fall and its bounty, then shows royal jelly on the ledger, and the Goal reads Swarm', () => {
    const app = play(lastCell());
    expect(ledger(app.root).some((l) => l?.startsWith('Royal jelly'))).toBe(false);
    app.session(10);
    expect(report(app.root)).toContain('Lilith falls · 1 min in');
    expect(report(app.root)).toContain('Royal jelly · +10 · bounty');
    expect(ledger(app.root)).toContain('Royal jelly · 10');
    expect(text(app.root.querySelector('.goal'))).toBe('Swarm');
  });
});

describe('tribute on screen (spec 06, Tribute)', () => {
  it('reports the tribute a session after the fall paid, with no bounty', () => {
    const app = play(lastCell());
    app.session(10);
    app.pass(MIN);
    const tend = [...app.root.querySelectorAll('.report-actions button')].find((b) => text(b) === 'Tend') as HTMLButtonElement | undefined;
    tend!.click();
    app.pass(16);
    app.session(60);
    // Lilith's bounty, 10, × 0.02 for the hour.
    expect(report(app.root)).toContain('Royal jelly · +0.2 · tribute');
    expect(report(app.root).some((l) => l?.endsWith('· bounty'))).toBe(false);
  });
});
