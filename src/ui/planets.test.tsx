// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { createHost } from './host';
import { advanceTo, apply, initialState, type GameState } from '../engine/engine';
import { inspectorText } from './inspector.test-helper';

const MIN = 60_000;

/** ☉'s level 3, where it grants the first option: 5.5 hours. */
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
const row = (root: Element) => root.querySelector('[aria-label="Planets"]');
const planets = (root: Element) => [...(row(root)?.querySelectorAll('button.planet') ?? [])].map((b) => text(b));
const marked = (root: Element) => [...(row(root)?.querySelectorAll('button.planet') ?? [])].filter((b) => b.hasAttribute('data-habit')).map((b) => text(b));
const reportLines = (root: Element) => [...(root.querySelector('[aria-label="Return report"]')?.querySelectorAll('.report-line') ?? [])].map((p) => text(p));
const inspector = (root: Element) => inspectorText(root) ?? [];

afterEach(() => {
  document.body.innerHTML = '';
});

describe('the planet row (spec 07, UI)', () => {
  it('is not on a fresh first screen', () => {
    expect(row(play().root)).toBeNull();
  });

  it('is not there after ☉’s first level, which grants no option', () => {
    const app = play({ Sun: 0.5 * 3600 - 2 * 60 });
    app.host.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 25, at: 0 });
    app.pass(25 * MIN);
    app.host.dispatch({ type: 'endFocus', at: 25 * MIN });
    app.draw();
    expect(reportLines(app.root)).toContain('☉ Sun · level 1');
    expect(row(app.root)).toBeNull();
  });

  it('appears when a session grants the first option (☉’s first talisman point, at level 2), seven planets in Tree order, the next session’s habit planet marked', () => {
    const app = play({ Sun: 2 * 3600 - 2 * 60, Moon: 600 });
    app.host.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 25, at: 0 });
    app.pass(MIN);
    expect(row(app.root)).toBeNull();
    app.pass(2 * MIN);
    expect(planets(app.root)).toEqual(['♄ 0', '♃ 0', '♂ 0', '☉ 2', '♀ 0', '☿ 0', '☽ 0']);
    expect(marked(app.root)).toEqual(['☽ 0']);
  });

  it('a click on a planet fills the Inspector with its card: its level, its hours against the next level’s, what it has granted and its next', () => {
    const app = play({ Sun: 6 * 3600, Moon: 4.5 * 3600 });
    row(app.root)!.querySelectorAll<HTMLButtonElement>('button.planet')[3]!.click();
    app.draw();
    expect(inspector(app.root)).toEqual(['Sun · level 3 · no habit', 'To level 4 · 6 / 9 h', 'Blessing · warmth ×1.03', 'Next · level 6 · propolis +1', 'Talismans · 0 of 1 placed · next at level 5 · each warmth ×1.05 on its cell and beside it', 'Granted · propolis +1 from level 3']);
    // The planet's symbol on the plate, and behind the card: drawing only, the heading names it.
    expect([...app.root.querySelectorAll('.inspector[data-side="planet"] :is(.plate, .ghost)[aria-hidden="true"]')].map((e) => e.textContent)).toEqual(['☉', '☉']);
    expect(app.root.querySelector<HTMLElement>('.inspector .meter i')!.style.width).toBe('66.7%');
    row(app.root)!.querySelectorAll<HTMLButtonElement>('button.planet')[6]!.click();
    app.draw();
    expect(inspector(app.root)).toEqual(['Moon · level 3 · habit Writing', 'To level 4 · 4.5 / 5 h', 'Blessing · breathers ×1.06', 'Next · level 4 · propolis +1']);
    // A planet offers nothing to do: the Inspector's cell actions stay off it.
    expect(app.root.querySelector('.inspector-actions')).toBeNull();
  });

  it('reads ♂’s level 1 as room for a champion, from the planet’s Inspector to the buildings panel’s champions', () => {
    const app = play({ Mars: 0.5 * 3600 });
    row(app.root)!.querySelectorAll<HTMLButtonElement>('button.planet')[2]!.click();
    app.draw();
    expect(inspector(app.root)).toContain('Granted · room for a champion from level 1');
    expect(app.root.querySelector('[aria-label="Front"] .mark-row.champions')?.getAttribute('aria-label')).toContain('Champions · 0 of 1');
  });

  it('stays through a breather', () => {
    const app = play({ Sun: SUN_3 });
    app.host.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 25, at: 0 });
    app.pass(25 * MIN);
    app.host.dispatch({ type: 'endFocus', at: 25 * MIN });
    app.host.dispatch({ type: 'dismiss', at: 25 * MIN });
    app.host.dispatch({ type: 'takeBreather', at: 25 * MIN });
    app.pass(MIN);
    expect(app.root.querySelector('[aria-label="Session"][data-mode="breather"]')).not.toBeNull();
    expect(planets(app.root)).toHaveLength(7);
  });
});

describe('the return report (spec 07, UI)', () => {
  it('names the level a session reached and what it grants', () => {
    const app = play({ Venus: 1.5 * 3600 - 2 * 60 });
    app.host.dispatch({ type: 'createHabit', name: 'Singing', planet: 'Venus', at: 0 });
    app.host.dispatch({ type: 'beginFocus', habit: 'h2', minutes: 25, at: 0 });
    app.pass(25 * MIN);
    app.host.dispatch({ type: 'endFocus', at: 25 * MIN });
    app.draw();
    expect(reportLines(app.root)).toContain('♀ Venus · level 2 · nectary');
  });
});

describe('the buildings panel’s propolis readout (spec 07, UI)', () => {
  it('gives the planets’ points apart, as one figure', () => {
    const app = play({ Sun: SUN_3 });
    // The lodge stands at once on held ground.
    app.host.dispatch({ type: 'place', kind: 'lodge', cell: '1,0', at: 0 });
    app.pass(16);
    expect(text(app.root.querySelector('[aria-label="Build"] .propolis-count'))).toBe('1 of 2 · 1 from planets');
  });
});

describe('the Grimoire’s Blessing (spec 07, UI)', () => {
  /** The Grimoire's titles after a 25-minute session on ☽'s habit with `planetTime` credited before it, its report closed. */
  const titlesAfter = (planetTime: GameState['planetTime']) => {
    const app = play(planetTime);
    app.host.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 25, at: 0 });
    app.pass(25 * MIN);
    app.host.dispatch({ type: 'endFocus', at: 25 * MIN });
    app.host.dispatch({ type: 'dismiss', at: 25 * MIN });
    app.draw();
    [...app.root.querySelectorAll('button')].find((b) => text(b) === 'Grimoire')!.click();
    app.draw();
    return [...app.root.querySelectorAll('.grimoire-list button')].map((b) => text(b));
  };

  it('appears with the planet row, as Planet level does', () => {
    expect(titlesAfter({})).toContain('Habit');
    expect(titlesAfter({})).not.toContain('Blessing');
    const titles = titlesAfter({ Sun: SUN_3 - 2 * 60 });
    expect(titles).toContain('Blessing');
    expect(titles.indexOf('Blessing')).toBe(titles.indexOf('Planet level') + 1);
  });
});
