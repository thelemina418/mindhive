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
/** The groups in the column's one panel, in order, by their names. */
const shown = (root: Element) => [...root.querySelectorAll('.column .panel > section')].map((s) => s.getAttribute('aria-label'));
/** Each group's caption: its name, and beside the Front's the front's word. */
const heads = (root: Element) => [...root.querySelectorAll('.column .panel .section-head')].map((h) => text(h));

afterEach(() => {
  document.body.innerHTML = '';
});

describe("the hive screen's column (#301, #322, #368)", () => {
  it('opens with the Inspector blank in the map’s foot, out of the column and of the top strip (#368), and one panel holding the four groups, Bees, Front, Build and Strength, under their captions: no tab strip', () => {
    const { root } = draw(seen());
    const column = root.querySelector('.column')!;
    expect(column.querySelector('.inspector')).toBeNull();
    expect(root.querySelector('.top .inspector')).toBeNull();
    expect(root.querySelector('main.hive + .map-foot > .inspector[data-empty]')).not.toBeNull();
    expect(root.querySelector('.map-foot + .column')).not.toBeNull();
    expect(root.querySelector('.inspector[data-empty]')?.childElementCount).toBe(0);
    expect(column.querySelector('[role="tablist"], [role="tab"]')).toBeNull();
    expect(column.querySelectorAll('.panel')).toHaveLength(1);
    // The propolis's point is free from the start, and the 160 honey a new game starts with covers a strength level (50, #343): both show from the first screen (spec 04, Settled).
    expect(shown(root)).toEqual(['Bees', 'Front', 'Build', 'Strength']);
    expect(heads(root)).toEqual(['Bees', 'Front · Holding', 'Build · 0 of 1', 'Strength · +5% a level']);
  });

  it('adds Strength under Bees, Front and Build only when it would show', () => {
    // Honey set by hand on a new game (every new game starts with 160): 60 covers a strength level (50); none covers none.
    // The buildings show whatever the honey, while the propolis's point is free.
    const some: GameState = { ...seen(), honey: D(60) };
    expect([showsBuildings(some), showsStrength(some)]).toEqual([true, true]);
    expect(shown(draw(some).root)).toEqual(['Bees', 'Front', 'Build', 'Strength']);
    document.body.innerHTML = '';
    expect(shown(draw({ ...seen(), honey: D(0) }).root)).toEqual(['Bees', 'Front', 'Build']);
  });

  it('keeps the groups in the order Bees, Front, Build, Strength, and keeps one once shown though the honey falls back under every price', () => {
    const rich = after(50);
    expect(showsStrength(rich)).toBe(true);
    const app = draw(rich);
    expect(shown(app.root)).toEqual(['Bees', 'Front', 'Build', 'Strength']);
    expect(heads(app.root).map((h) => h?.split(' · ')[0])).toEqual(['Bees', 'Front', 'Build', 'Strength']);
    // A new game with no honey, set by hand (every new game starts with 160): under every price. The buildings show
    // whatever the honey, while the propolis's point is free.
    const poor: GameState = { ...seen(), honey: D(0) };
    app.redraw(poor);
    expect([showsBuildings(poor), showsStrength(poor)]).toEqual([true, false]);
    expect(shown(app.root)).toEqual(['Bees', 'Front', 'Build', 'Strength']);
  });

  it('keeps the tending panel in focus and in a breather: the same groups and rows in the same places, with no control in it, and the controls again in tending (ADR 0025, #386)', () => {
    const s = after(50);
    const app = draw(s);
    /** Every row and place of the panel, in order: what must stay where it is. */
    const places = () => [...app.root.querySelectorAll('.column .panel :is(.group, .section-head, .mix, .mark-row, .mark-row > *, .building-kinds li, .strength-kind, .strength-kind > *, .swarm-row)')].map((el) => `${el.tagName.toLowerCase()}.${el.getAttribute('class') ?? ''}`);
    const controls = () => app.root.querySelectorAll('.column .panel :is(button, input, select)');
    const tending = places();
    expect(tending.length).toBeGreaterThan(15);
    expect(controls().length).toBeGreaterThan(5);
    app.redraw(acted(s, { type: 'beginFocus', habit: null, minutes: null, at: 50 * MIN }));
    expect(app.root.querySelector('.column .panel')?.getAttribute('data-mode')).toBe('focus');
    expect(shown(app.root)).toEqual(['Bees', 'Front', 'Build', 'Strength']);
    expect(places()).toEqual(tending);
    expect(controls()).toHaveLength(0);
    // A control whose room no column holds leaves a stand-in, which says and takes nothing.
    const standIns = [...app.root.querySelectorAll('.column .panel .stand-in')];
    expect(standIns.length).toBeGreaterThan(0);
    expect(standIns.every((el) => el.getAttribute('aria-hidden') === 'true' && el.tagName === 'SPAN')).toBe(true);
    // The breather the first session banked, taken: the same panel.
    app.redraw(acted(s, { type: 'takeBreather', at: 50 * MIN }));
    expect(app.root.querySelector('.column .panel')?.getAttribute('data-mode')).toBe('breather');
    expect(shown(app.root)).toEqual(['Bees', 'Front', 'Build', 'Strength']);
    expect(places()).toEqual(tending);
    expect(controls()).toHaveLength(0);
    expect(app.root.querySelectorAll('.column .panel')).toHaveLength(1);
    app.redraw(s);
    expect(places()).toEqual(tending);
    expect(controls().length).toBeGreaterThan(5);
  });

  it('leaves the return report out of the column and the frame: it is a modal over the screen (#324)', () => {
    const { root } = draw(after(11, false));
    expect(root.querySelector('[aria-label="Return report"]')?.closest('.frame')).toBeNull();
    expect(root.querySelector('main.hive')?.previousElementSibling).toBeNull();
  });

  it('after the first fall, closes the panel with the Swarm row: the royal jelly, the line saying where the next swarm goes, and Swarm', () => {
    const fell = acted(advanceTo(acted(advanceTo(lastCell(), 0), { type: 'seeOpening', at: 0 }, { type: 'beginFocus', habit: null, minutes: 10, at: 0 }), 10 * MIN), { type: 'endFocus', at: 10 * MIN });
    const { root } = draw(acted(fell, { type: 'dismiss', at: 10 * MIN }));
    // The hive swarmed by itself to Gamaliel at the fall: the frame is the hive's, its panel the tending panel.
    expect(root.querySelector('.frame main.hive svg.map')?.getAttribute('data-shell')).toBe('gamaliel');
    expect(shown(root)).toEqual(['Bees', 'Front', 'Build', 'Strength']);
    const row = root.querySelector('.column .panel > .swarm-row');
    expect(text(row?.querySelector('.ledger'))).toBe('Royal jelly · 10');
    expect(text(row?.querySelector('.swarm-line'))).toBe('Swarms to Samael when Gamaliel falls');
    expect(row?.querySelector('button.swarm')).not.toBeNull();
  });
});
