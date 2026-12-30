// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { createHost } from './host';
import { advanceTo, apply, initialState, type GameState } from '../engine/engine';

const MIN = 60_000;

/** ☉'s level 3: 5.5 hours. */
const SUN_3 = 5.5 * 3600;

/**
 * The App drawn through a host on a fake clock, on the first screen with a
 * Writing habit (h1) on ☽, and `planetTime` already credited: hours of play
 * are slow to reach, so they are spread over the state.
 */
function play(planetTime: GameState['planetTime'] = {}) {
  let t = 0;
  const seen = apply(apply(advanceTo(initialState(), 0), { type: 'seeOpening', at: 0 }), { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 });
  const host = createHost({ ...seen, planetTime }, t);
  const root = document.createElement('div');
  document.body.append(root);
  const selected = signal<string | null>(null);
  const view = signal<View>('hive');
  const draw = () =>
    render(
      <App state={host.state} dispatch={host.dispatch} now={() => t} view={view} selected={selected} saves={{ exportText: () => '', importText: () => true, clearSave: () => {} }} />,
      root,
    );
  draw();
  return {
    host,
    root,
    selected,
    draw,
    pass(ms: number) {
      t += ms;
      host.frame(t);
      draw();
    },
  };
}

const text = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, ' ').trim();
const reportLines = (root: Element) => [...(root.querySelector('[aria-label="Return report"]')?.querySelectorAll('.report-line') ?? [])].map((p) => text(p));

afterEach(() => {
  document.body.innerHTML = '';
});

describe('the planets’ levels in the session planner (spec 07, UI; #569)', () => {
  /** The planner opened: each planet's words on its segment, and how full its band is. */
  const segments = (planetTime: GameState['planetTime']) => {
    const app = play(planetTime);
    app.root.querySelector<HTMLButtonElement>('[aria-label="Change plan"]')?.click();
    if (app.root.querySelector('.planet-choice') === null) [...app.root.querySelectorAll('button')].find((b) => text(b)?.startsWith('Begin focus'))!.click();
    app.draw();
    const all = [...app.root.querySelectorAll('.planet-choice button')];
    return { words: all.map((b) => text(b)), bands: all.map((b) => b.querySelector<HTMLElement>('.band i')!.style.width) };
  };

  it('are not there before the first', () => {
    const { words, bands } = segments({});
    expect(words).toEqual(['♄Saturn', '♃Jupiter', '♂Mars', '☉Sun', '♀Venus', '☿Mercury', '☽Moon']);
    expect(new Set(bands)).toEqual(new Set(['100%']));
  });

  it('are each on its planet once any has one, its band as full as the way to the next', () => {
    const { words, bands } = segments({ Sun: 6 * 3600, Moon: 4.5 * 3600 });
    expect(words).toEqual(['♄Saturnlevel 0', '♃Jupiterlevel 0', '♂Marslevel 0', '☉Sunlevel 3', '♀Venuslevel 0', '☿Mercurylevel 0', '☽Moonlevel 3']);
    // ☉ from 5.5 hours to 9: half an hour of three and a half.
    expect(bands[3]).toBe('14.3%');
    expect(bands[0]).toBe('0.0%');
  });
});

describe('the planets’ levels on the hive screen (spec 07, UI; #571)', () => {
  /** The line over the Inspector: each planet's symbol and level, the one the session or the plan is given to, and how full its bar is. */
  const line = (root: Element) => {
    const all = [...root.querySelectorAll<HTMLElement>('.map-tools > .planet-levels > li')];
    return { read: all.map((li) => `${text(li.querySelector('[aria-hidden]'))}${text(li.querySelector('b'))}`), given: all.filter((li) => li.dataset.given).map((li) => li.dataset.planet), band: (planet: string) => all.find((li) => li.dataset.planet === planet)?.querySelector<HTMLElement>('.band i')?.style.width };
  };

  it('stand over the Inspector from the first any planet reaches', () => {
    expect(line(play({}).root).read).toEqual([]);
    const { read, band } = line(play({ Sun: 6 * 3600, Moon: 4.5 * 3600 }).root);
    expect(read).toEqual(['♄0', '♃0', '♂0', '☉3', '♀0', '☿0', '☽3']);
    expect(band('Sun')).toBe('14.29%');
  });

  it('move with a session, in the header what it has added apart from what stood before', () => {
    const app = play({ Sun: 6 * 3600, Moon: 4.5 * 3600 });
    const way = () => app.root.querySelector('.session-bar .level-way');
    const bars = () => [...way()!.querySelectorAll<HTMLElement>('i')].map((i) => i.style.width);
    expect(way()).toBeNull();
    app.host.dispatch({ type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 50, at: 0 });
    app.draw();
    expect([text(way()), way()?.getAttribute('data-planet')]).toEqual(['level 3', 'Moon']);
    const [now, before] = bars();
    expect(now).toBe(before);
    app.pass(25 * MIN);
    expect(parseFloat(bars()[0]!)).toBeGreaterThan(parseFloat(now!) + 5);
    expect(bars()[1]).toBe(before);
    expect(line(app.root).given).toEqual(['Moon']);
    expect(line(app.root).band('Moon')).toBe(bars()[0]);
  });

  it('are not in the header before the first', () => {
    const app = play({});
    app.host.dispatch({ type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 50, at: 0 });
    app.draw();
    expect(app.root.querySelector('.level-way')).toBeNull();
  });
});

describe('the return report (spec 07, UI)', () => {
  it('names the level a session reached', () => {
    const app = play({ Venus: 1.5 * 3600 - 2 * 60 });
    app.host.dispatch({ type: 'createHabit', name: 'Singing', planet: 'Venus', at: 0 });
    app.host.dispatch({ type: 'beginFocus', planet: 'Venus', habit: 'h2', minutes: 25, at: 0 });
    app.pass(25 * MIN);
    app.host.dispatch({ type: 'endFocus', at: 25 * MIN });
    app.draw();
    expect(reportLines(app.root)).toContain('♀ Venus · level 2');
  });
});

describe('the Grimoire’s page of the planets (spec 07, UI)', () => {
  /** The rows of the Grimoire's planets after a 25-minute session on ☽'s habit with `planetTime` credited before it, its report closed. */
  const rowsAfter = (planetTime: GameState['planetTime']) => {
    const app = play(planetTime);
    app.host.dispatch({ type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 25, at: 0 });
    app.pass(25 * MIN);
    app.host.dispatch({ type: 'endFocus', at: 25 * MIN });
    app.host.dispatch({ type: 'dismiss', at: 25 * MIN });
    app.draw();
    [...app.root.querySelectorAll('button')].find((b) => text(b) === 'Grimoire')!.click();
    app.draw();
    [...app.root.querySelectorAll<HTMLButtonElement>('.grimoire-index button')].find((b) => text(b) === 'Planets and habits')!.click();
    app.draw();
    return [...app.root.querySelectorAll('.planet-table li')].map((li) => text(li));
  };

  it('gives each planet’s level as it stands, and its building once met', () => {
    // 25 minutes reach no level: ☉'s first is at half an hour.
    expect(rowsAfter({})).toHaveLength(7);
    expect(rowsAfter({})).toContain('☉Sunlevel 0Heart');
    expect(rowsAfter({ Sun: SUN_3 - 2 * 60 })).toContain('☉Sunlevel 3Heart');
    // Scouts are met on Samael.
    expect(rowsAfter({})).toContain('☿Mercurylevel 0');
  });
});
