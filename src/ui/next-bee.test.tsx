// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { createHost } from './host';
import { BEGUN } from './panel-play.test-helper';
import { lastCell } from '../engine/ground.test-helper';
import { advanceTo, apply, bees, fallen, HEART, initialState, type GameState } from '../engine/engine';

/** The App drawn through a host on a fake clock, from `first` with the Opening seen. */
function play(first: GameState = initialState(5)) {
  let t = 0;
  const host = createHost(apply(advanceTo(first, 0), { type: 'seeOpening', at: 0 }), t);
  const root = document.createElement('div');
  document.body.append(root);
  const draw = () =>
    render(<App state={host.state} dispatch={host.dispatch} now={() => t} view={signal<View>('hive')} selected={signal<string | null>(null)} saves={{ exportText: () => '', importText: () => true, clearSave: () => {} }} />, root);
  draw();
  return {
    host,
    root,
    at: () => t,
    pass(ms: number) {
      t += ms;
      host.frame(t);
      draw();
    },
  };
}

const line = (root: Element) => root.querySelector('[aria-label="Bees"] .next-bee')!;
const heart = (root: Element) => root.querySelector(`svg.map [data-cell="${HEART}"] .hatching`);
const grown = (el: Element | null) => Number(el?.getAttribute('data-grown'));

afterEach(() => {
  document.body.innerHTML = '';
});

describe('a bee’s hatching is seen (spec #400, item 1)', () => {
  it('fills the Bees group’s hex and the Heart’s ring as the next bee grows, and a bee rises once as it hatches', () => {
    const app = play({ ...initialState(5), history: BEGUN });
    const start = bees(app.host.state.value).total;
    // In tending nothing plays: the next bee is read, at its full time, and no bee rises.
    expect(line(app.root).textContent).toBe('next in 5:34');
    expect(grown(line(app.root))).toBe(0);
    app.host.dispatch({ type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: app.at() });
    // Halfway, and between steps: the fill follows the clock, not the step.
    app.pass(166_500);
    expect(line(app.root).textContent).toBe('next in 2:48');
    expect(grown(line(app.root))).toBeCloseTo(166.5 * 0.003, 2);
    expect(grown(heart(app.root))).toBeCloseTo(166.5 * 0.003, 2);
    expect(heart(app.root)!.querySelector('.hatched')).toBeNull();
    // The bee hatches: the fill starts again, and one bee rises out of the ring.
    app.pass(167_500);
    expect(bees(app.host.state.value).total).toBe(start + 1);
    expect(grown(heart(app.root))).toBeCloseTo(0, 2);
    const risen = heart(app.root)!.querySelector('.hatched')!;
    expect(risen.getAttribute('data-hatched')).toBe(String(start + 1));
    // It rises once: the same bee is not drawn again on the next frames, and a pause holds it.
    app.pass(1_000);
    expect(heart(app.root)!.querySelector('.hatched')).toBe(risen);
    app.host.dispatch({ type: 'pause', at: app.at() });
    app.pass(0);
    expect(heart(app.root)!.getAttribute('data-paused')).toBe('true');
  });

  it('goes on once the shell has fallen with nothing marked: the hive stays on it and plays on, hatching', () => {
    const app = play(lastCell());
    app.host.dispatch({ type: 'beginFocus', planet: 'Sun', habit: null, minutes: 10, at: 0 });
    app.pass(10 * 60_000);
    expect(fallen(app.host.state.value)).toBe(true);
    expect(line(app.root).getAttribute('data-none')).toBeNull();
    expect(heart(app.root)).not.toBeNull();
  });
});
