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

const marks = (root: HTMLElement) => [...root.querySelectorAll<SVGElement>('[data-mark]')];

afterEach(() => {
  document.body.innerHTML = '';
});

describe('bees on the map (spec 02, Bees)', () => {
  it('draws the bees as tiered marks, caste by shape, each naming its identity, post, cell and where it is drawn', () => {
    const { root } = draw(withBees(61));
    // 61 bees: 21 soldiers and 40 workers, at their posts.
    const all = marks(root);
    const bees = all.reduce((n, m) => n + Number(/\bt(\d+)\b/.exec(m.getAttribute('class')!)![1]), 0);
    expect(bees).toBe(61);
    for (const m of all) {
      expect(m.classList.contains('bee')).toBe(true);
      expect(m.dataset.post).toMatch(/^-?\d+,-?\d+$/);
      expect(m.dataset.at).toBe(m.dataset.post);
      expect(Number.isFinite(Number(m.dataset.x)) && Number.isFinite(Number(m.dataset.y))).toBe(true);
    }
    expect(new Set(all.map((m) => m.dataset.mark)).size).toBe(all.length);
    // A worker is a dot, a soldier a triangle.
    expect(root.querySelector('.bee.worker circle')).not.toBeNull();
    expect(root.querySelector('.bee.soldier polygon')).not.toBeNull();
  });

  it('counts a thousand bees in a few marks, with nothing on the map saying what a dot stands for', () => {
    const { root } = draw(withBees(1000));
    expect(marks(root).length).toBeLessThan(80);
    expect(root.querySelector('.bee.t100')).not.toBeNull();
    expect(root.querySelector('.dot-scale')).toBeNull();
  });

  it('keeps each mark from frame to frame, and hatches a new one at the Heart', async () => {
    const { root, show } = draw(withBees(20));
    const before = marks(root).map((m) => m.dataset.mark);
    await show(withBees(21), 100);
    const after = marks(root);
    const born = after.filter((m) => !before.includes(m.dataset.mark));
    expect(born.length).toBeGreaterThan(0);
    expect(born.some((m) => m.dataset.at === HEART)).toBe(true);
  });

  it('marks each cell with its notch count', () => {
    // 500 bees on a new game's ground (by hand: the brood no play reaches), soldiers past what the front can use: round(40% × 500) = 200 soldiers,
    // past the front's room. Each of her front cells recovers 0.0025 × 1 000 = 2.5/s; every edge gets its 4 at warmth 0.7
    // (#341). 1,1, the lead, is struck across two edges, 5.6/s, against a recovery harried to half, 1.25/s (4.5, three
    // notches); the rest across one or two, 2.8 or 5.6/s (÷ 2.5 = 1.1 or 2.2, two).
    const s = acted({ ...initialState(11), hive: { ...initialState(11).hive, ...broodOf(500) } }, { type: 'setOnlyUsable', onlyUsable: false, at: 0 });
    const { root } = draw(s);
    const notched = (key: string) => root.querySelector(`[data-cell="${key}"]`)!.getAttribute('data-notches');
    expect(['0,2', '1,1', '2,-1', '2,-2', '2,0'].map(notched)).toEqual(['2', '3', '2', '2', '2']);
    expect(notched(HEART)).toBe('0');
  });

  it('marks each cell the hive strikes now, and no other', () => {
    const state = initialState(11);
    const { root } = draw(state);
    const struck = [...root.querySelectorAll<SVGElement>('[data-struck]')].map((g) => g.dataset.cell).sort();
    expect(struck).toEqual(Object.keys(strikes(state)).filter((k) => strikes(state)[k]! > 0).sort());
    expect(struck.length).toBeGreaterThan(0);
    // The Heart, a hive cell, is never struck.
    expect(root.querySelector(`[data-cell="${HEART}"]`)!.hasAttribute('data-struck')).toBe(false);
  });
});
