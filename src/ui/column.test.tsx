// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { acted } from '../engine/cadence.test-helper';
import { lastCell } from '../engine/ground.test-helper';
import { advanceTo, initialState, showsBuildings, showsStrength, type GameState } from '../engine/engine';
import { D } from '../engine/num';

const MIN = 60_000;

/** The App drawn for `state`; `redraw` draws it again for a new state, in the same App, as a host's frame does. */
function draw(first: GameState) {
  const state = signal(first);
  const root = document.createElement('div');
  document.body.append(root);
  const app = <App state={state} dispatch={() => {}} now={() => 0} view={signal<View>('hive')} selected={signal<string | null>(null)} saves={{ exportText: () => '', importText: () => true, clearSave: () => {} }} />;
  render(app, root);
  return {
    root,
    redraw(next: GameState) {
      state.value = next;
      render(app, root);
    },
  };
}

const seen = (): GameState => acted(advanceTo(initialState(5), 0), { type: 'seeOpening', at: 0 });
/** `seen()` after an untimed focus session of `minutes`, ended; the return report still open unless `dismissed`. */
const after = (minutes: number, dismissed = true): GameState => {
  const ended = acted(advanceTo(acted(seen(), { type: 'beginFocus', habit: null, minutes: null, at: 0 }), minutes * MIN), { type: 'endFocus', at: minutes * MIN });
  return dismissed ? acted(ended, { type: 'dismiss', at: minutes * MIN }) : ended;
};

const text = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, ' ').trim();
/** The sections in the column's one panel, in order, by their heads. */
const shown = (root: Element) => [...root.querySelectorAll('.column .panel > section')].map((s) => s.getAttribute('aria-label'));
const heads = (root: Element) => [...root.querySelectorAll('.column .panel .section-head')].map((h) => text(h));

afterEach(() => {
  document.body.innerHTML = '';
});

describe("the hive screen's column (#301, #322, #323)", () => {
  it('opens with the Inspector blank, out of the column between the map and it (#323), and one panel holding the orders, the buildings and strength, under their heads: no tab strip', () => {
    const { root } = draw(seen());
    const column = root.querySelector('.column')!;
    expect(column.querySelector('.inspector')).toBeNull();
    expect(root.querySelector('main.hive + .inspector[data-empty] + .column')).not.toBeNull();
    expect(root.querySelector('.inspector[data-empty]')?.childElementCount).toBe(0);
    expect(column.querySelector('[role="tablist"], [role="tab"]')).toBeNull();
    expect(column.querySelectorAll('.panel')).toHaveLength(1);
    // The allowance's point is free from the start, and the 160 honey a new game starts with covers a strength level (50, #343): both show from the first screen (spec 04, Settled).
    expect(shown(root)).toEqual(['Orders', 'Buildings', 'Strength']);
    expect(heads(root)).toEqual(['Orders', 'Buildings', 'Strength']);
  });

  it('adds Strength under Orders and Buildings only when it would show', () => {
    // Honey set by hand on a new game (every new game starts with 160): 60 covers a strength level (50); none covers none.
    // The buildings show whatever the honey, while the allowance's point is free.
    const some: GameState = { ...seen(), honey: D(60) };
    expect([showsBuildings(some), showsStrength(some)]).toEqual([true, true]);
    expect(shown(draw(some).root)).toEqual(['Orders', 'Buildings', 'Strength']);
    document.body.innerHTML = '';
    expect(shown(draw({ ...seen(), honey: D(0) }).root)).toEqual(['Orders', 'Buildings']);
  });

  it('keeps the sections in the order Orders, Buildings, Strength, and keeps one once shown though the honey falls back under every price', () => {
    const rich = after(50);
    expect(showsStrength(rich)).toBe(true);
    const app = draw(rich);
    expect(shown(app.root)).toEqual(['Orders', 'Buildings', 'Strength']);
    expect(heads(app.root)).toEqual(['Orders', 'Buildings', 'Strength']);
    // A new game with no honey, set by hand (every new game starts with 160): under every price. The buildings show
    // whatever the honey, while the allowance's point is free.
    const poor: GameState = { ...seen(), honey: D(0) };
    app.redraw(poor);
    expect([showsBuildings(poor), showsStrength(poor)]).toEqual([true, false]);
    expect(shown(app.root)).toEqual(['Orders', 'Buildings', 'Strength']);
  });

  it('keeps every section in view in focus, its controls drawn disabled', () => {
    const s = after(50);
    const app = draw(s);
    app.redraw(acted(s, { type: 'beginFocus', habit: null, minutes: null, at: 50 * MIN }));
    expect(shown(app.root)).toEqual(['Orders', 'Buildings', 'Strength']);
    expect([...app.root.querySelectorAll<HTMLButtonElement>('.column .panel button')].every((b) => b.disabled)).toBe(true);
  });

  it('leaves the return report out of the column and the frame: it is a modal over the screen (#324)', () => {
    const { root } = draw(after(11, false));
    expect(root.querySelector('[aria-label="Return report"]')?.closest('.frame')).toBeNull();
    expect(root.querySelector('main.hive')?.previousElementSibling).toBeNull();
  });

  it('keeps the frame in the bivouac: the faint map, the Inspector, the bivouac’s panel, and the ledger’s slots empty before Royal jelly', () => {
    const fell = acted(advanceTo(acted(advanceTo(lastCell(), 0), { type: 'seeOpening', at: 0 }, { type: 'beginFocus', habit: null, minutes: 10, at: 0 }), 10 * MIN), { type: 'endFocus', at: 10 * MIN });
    const { root } = draw(acted(fell, { type: 'dismiss', at: 10 * MIN }, { type: 'swarm', at: 10 * MIN }));
    expect(root.querySelector('.frame[data-bivouac] main.hive svg.map.faint')).not.toBeNull();
    expect(root.querySelector('.frame[data-bivouac] > .inspector')).not.toBeNull();
    expect(shown(root)).toEqual(['Bivouac']);
    expect([...root.querySelectorAll('.ledger')].map((l) => [l.getAttribute('data-slot'), text(l)])).toEqual([
      ['honey', ''],
      ['bees', ''],
      ['front', ''],
      ['jelly', 'Royal jelly · 10'],
    ]);
  });
});
