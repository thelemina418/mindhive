// @vitest-environment happy-dom
/** The bees drawn on the map (spec 02, Drawing it, Bees), as the browser check reads them. */
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { HEART, initialState, strikes, type GameState } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { broodOf } from '../engine/ground.test-helper';

/** `s` with its Opening seen, through the action that sees it. */
const opened = (s: GameState): GameState => acted(s, { type: 'seeOpening', at: 0 });

/** Draws the App for a state that can change, on a wall clock the test sets (ms). */
function draw(first: GameState) {
  const root = document.createElement('div');
  document.body.append(root);
  // The Opening seen: the first screen, as every frame after it.
  const state = signal(opened(first));
  const clock = { ms: 0 };
  render(
    <App
      state={state}
      dispatch={() => {}}
      now={() => 0}
      wall={() => clock.ms}
      view={signal<View>('hive')}
      selected={signal<string | null>(null)}
      saves={{ exportText: () => '', importText: () => true, clearSave: () => {} }}
    />,
    root,
  );
  const show = async (next: GameState, ms: number) => {
    clock.ms = ms;
    state.value = opened(next);
    await new Promise((r) => setTimeout(r, 0));
  };
  return { root, show };
}

/** A new game with `brood` bees: below the 400 it starts with, or more on its first ground, which no play reaches (the hive takes ground as its brood grows). */
const withBees = (brood: number): GameState => {
  const s = initialState(11);
  return { ...s, hive: { ...s.hive, ...broodOf(brood) } };
};

const dots = (root: HTMLElement) => [...root.querySelectorAll<SVGElement>('[data-dot]')];

afterEach(() => {
  document.body.innerHTML = '';
});

describe('bees on the map (spec 02, Bees)', () => {
  it('draws a dot for each bee, in the hive hue, each naming its identity, post and cell', () => {
    const { root } = draw(withBees(61));
    expect(dots(root)).toHaveLength(61);
    for (const d of dots(root)) {
      expect(d.classList.contains('bee')).toBe(true);
      expect(d.dataset.post).toMatch(/^-?\d+,-?\d+$/);
      expect(d.dataset.at).toBe(d.dataset.post);
    }
    expect(new Set(dots(root).map((d) => d.dataset.dot)).size).toBe(61);
    expect(root.querySelector('.map')!.getAttribute('data-bees-per-dot')).toBe('1');
    expect(root.querySelector('.dot-scale')).toBeNull();
  });

  it('past 160 bees, shows how many bees each dot stands for', () => {
    const { root } = draw(withBees(1000));
    expect(dots(root)).toHaveLength(143);
    expect(root.querySelector('.map')!.getAttribute('data-bees-per-dot')).toBe('7');
    expect(root.querySelector('.dot-scale')!.textContent).toBe('One dot · 7 bees');
  });

  it('keeps each dot from frame to frame, and hatches a new one at the Heart', async () => {
    const { root, show } = draw(withBees(20));
    const before = dots(root).map((d) => d.dataset.dot);
    await show(withBees(21), 100);
    const after = dots(root).map((d) => d.dataset.dot);
    expect(after.slice(0, 20)).toEqual(before);
    expect(dots(root)[20]!.dataset.at).toBe(HEART);
  });

  it('marks each cell with its notch count', () => {
    // 500 bees on a new game's ground (by hand: the hive takes ground as its brood grows). 175 soldiers strike -1,2 105/s against 31.36/s recovery (three notches) and leave 1,1 unstruck.
    const { root } = draw({ ...initialState(11), hive: { ...initialState(11).hive, ...broodOf(500) } });
    expect(root.querySelector('[data-cell="-1,2"]')!.getAttribute('data-notches')).toBe('3');
    expect(root.querySelector('[data-cell="1,1"]')!.getAttribute('data-notches')).toBe('0');
    expect(root.querySelector(`[data-cell="${HEART}"]`)!.getAttribute('data-notches')).toBe('0');
  });

  it('marks each cell the hive strikes now, and no other', () => {
    const state = initialState(11);
    const { root } = draw(state);
    const struck = [...root.querySelectorAll<SVGElement>('[data-struck]')].map((g) => g.dataset.cell).sort();
    expect(struck).toEqual(Object.keys(strikes(state)).filter((k) => strikes(state)[k]! > 0).sort());
    expect(struck.length).toBeGreaterThan(0);
    // A hive cell notched for the push back on it is not struck.
    expect(root.querySelector(`[data-cell="${HEART}"]`)!.hasAttribute('data-struck')).toBe(false);
  });
});
