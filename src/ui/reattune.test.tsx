// @vitest-environment happy-dom
/** Re-attuning in the Almanac (spec 06, UI): offered in the bivouac and nowhere else, through the host. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { browser } from './tab.test-helper';
import { acted } from '../engine/cadence.test-helper';
import { lastCell } from '../engine/ground.test-helper';
import { advanceTo } from '../engine/engine';

const MIN = 60_000;

const text = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, ' ').trim();

/** Lilith a cell from falling in a fake browser, the Opening seen, Writing (h1) on ☽ and Running (h2) on ♂, drawn on the hive. */
function opened() {
  const b = browser(
    acted(
      advanceTo(lastCell(), 0),
      { type: 'seeOpening', at: 0 },
      { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 },
      { type: 'createHabit', name: 'Running', planet: 'Mars', at: 0 },
    ),
  );
  const tab = b.open();
  const root = document.createElement('div');
  document.body.append(root);
  const view = signal<View>('hive');
  const redraw = () =>
    render(
      <App state={tab.state} dispatch={tab.dispatch} now={b.now} view={view} selected={signal(null)} saves={{ exportText: () => '', importText: () => true, clearSave: () => {} }} />,
      root,
    );
  redraw();
  const button = (name: string) => [...root.querySelectorAll('button')].find((el) => text(el) === name || el.getAttribute('aria-label') === name);
  const click = async (name: string) => {
    const el = button(name);
    if (!el) throw new Error(`no button ${name}`);
    el.click();
    await Promise.resolve();
    redraw();
  };
  return {
    root,
    tab,
    click,
    /** The planet select of the habit named `name`, if drawn. */
    planetOf: (name: string) => root.querySelector<HTMLSelectElement>(`select[aria-label="${name} planet"]`),
    /** Lilith's fall in a 10-minute session on Writing, its report closed with `Tend`. */
    async fall() {
      tab.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 10, at: b.now() });
      b.pass(10 * MIN);
      tab.frame(b.now());
      redraw();
      await click('End');
      await click('Keep tending');
    },
    redraw,
  };
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = '';
});

describe('re-attuning in the Almanac (spec 06, UI)', () => {
  it('is not offered in tending', async () => {
    const app = opened();
    await app.fall();
    await app.click('Almanac');
    expect(app.root.querySelector('section.almanac')).not.toBeNull();
    expect(app.planetOf('Writing')).toBeNull();
  });

  it('is offered in the bivouac: the habit’s planet and the planets free, and a choice moves it', async () => {
    const app = opened();
    await app.fall();
    await app.click('Swarm');
    await app.click('Almanac');
    const select = app.planetOf('Writing')!;
    expect(select).not.toBeNull();
    expect([...select.options].map((o) => text(o))).toEqual(['♄ Saturn', '♃ Jupiter', '☉ Sun', '♀ Venus', '☿ Mercury', '☽ Moon']);
    expect(select.value).toBe('Moon');
    const time = app.tab.state.value.planetTime;
    select.value = 'Venus';
    select.dispatchEvent(new Event('change', { bubbles: true }));
    app.redraw();
    expect(app.tab.state.value.habits[0]!.planet).toBe('Venus');
    expect(app.tab.state.value.planetTime).toEqual(time);
    expect(text(app.root.querySelector('li.habit .span'))).toMatch(/^Venus · /);
    expect(text(app.root.querySelector('li.habit .habit-mark'))).toBe('♀');
  });

  it('is gone once the bivouac is left', async () => {
    const app = opened();
    await app.fall();
    await app.click('Swarm');
    await app.click('Take flight');
    await app.click('Almanac');
    expect(app.planetOf('Writing')).toBeNull();
  });
});
