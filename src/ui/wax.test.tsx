// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './App';
import { createHost } from './host';
import { inspectorLines } from './inspect';
import { rowReads } from './mark-rows.test-helper';
import { advanceTo, apply, initialState, type Action, type GameState } from '../engine/engine';

/**
 * Push back in plain form (spec 02, The tended hive, Push back; spec 04,
 * Orders, Walls to keep; #344; #368): the wax rows of the tending panel's
 * Front group, her alarm with her next husk and the walls-kept order, each
 * cell of the front's walls on the map, and a husk in flight.
 */

/** The App drawn through a host on a fake clock, from `state` (a new game on Lilith unless given), its Opening seen and a Writing habit (h1) made. */
function play(state: GameState = initialState(0, 'lilith')) {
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
    host,
    root,
    pass(ms: number) {
      t += ms;
      host.frame(t);
      draw();
    },
  };
}

const text = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, ' ').trim();
/** The wax rows: her alarm and the walls-kept order, in the Front group (#368). */
const section = (root: Element) => root.querySelector('[aria-label="Front"] .mark-row.walls');
const lines = (root: Element) => [...root.querySelectorAll('[aria-label="Front"] :is(.mark-row.walls, .alarm-row)')].map((l) => l.getAttribute('aria-label'));
const every = (root: Element) => section(root)!.querySelector<HTMLButtonElement>('button[aria-label="Keep every wall a cell can hold"]')!;
const step = (root: Element, name: string) => section(root)!.querySelector<HTMLButtonElement>(`button[aria-label="${name}"]`)!;
const sectionHeads = (root: Element) => [...root.querySelectorAll('.panel .section-head')].map((h) => text(h));
const mapMark = (root: Element, selector: string) => root.querySelector(`svg.map ${selector}`);

afterEach(() => {
  document.body.innerHTML = '';
});

describe('the wax rows of the Front group (spec 04, Orders, Walls to keep; #368)', () => {
  it('follows the aim on Lilith: every wall kept, a bar of kept against what a cell can hold, and her alarm with her next husk small beside it; a cell’s walls are its reading in the Inspector', () => {
    const app = play();
    expect(sectionHeads(app.root).slice(0, 2)).toEqual(['Bees', 'Front · Holding']);
    expect(rowReads(app.root.querySelector('[aria-label="Front"]')).map((l) => l?.split(' · ')[0])).toEqual(['Aim', 'Walls kept', 'Her alarm']);
    // A new game: alarm 0, her next husk in 240 s taking 100 wax. Every wall a cell can hold is kept: 3.
    expect(lines(app.root)).toEqual(['Walls kept · every wall · 3', 'Her alarm · 0 · next husk 240 s · 100 wax']);
    expect([text(section(app.root)?.querySelector('.count')), section(app.root)?.querySelector<HTMLElement>('.bar .fill')?.style.width]).toEqual(['3 / 3', '100.00%']);
    expect([...app.root.querySelectorAll('[aria-label="Front"] .alarm-row > :not(.mark)')].map((e) => text(e))).toEqual(['Her alarm', 'next husk 240 s · 100 wax', '0']);
    expect(every(app.root).getAttribute('aria-pressed')).toBe('true');
    // No cell's walls are listed in the panel: her starting ground's, full at 3 walls of 100 each, are each cell's
    // reading, in the Inspector (`heldFacts`, inspect-tended.test.ts) and on the map.
    expect(app.root.querySelector('.panel .front-walls, .panel [data-walls]')).toBeNull();
    expect(inspectorLines(app.host.state.value, '1,0')).toContain('Walls · 3/3');
  });

  it('is not drawn on Propylaia, which sends no husks', () => {
    const app = play(initialState(0, 'propylaia'));
    expect(section(app.root)).toBeNull();
    expect(app.root.querySelector('.panel [data-alarm]')).toBeNull();
  });

  it('keeps a number of walls once `every` is off, stepped by its −/+ pair, and waits for tending', () => {
    const app = play();
    every(app.root).click();
    app.pass(16);
    expect(app.host.state.value.orders.keep).toBe(3);
    expect(every(app.root).getAttribute('aria-pressed')).toBe('false');
    expect(lines(app.root)[0]).toBe('Walls kept · 3 · 3 of 3');
    step(app.root, 'Keep fewer walls').click();
    app.pass(16);
    expect(app.host.state.value.orders.keep).toBe(2);
    expect(lines(app.root)[0]).toBe('Walls kept · 2 · 2 of 3');
    expect([text(section(app.root)?.querySelector('.count')), section(app.root)?.querySelector<HTMLElement>('.bar .fill')?.style.width]).toEqual(['2 / 3', '66.67%']);
    // From every wall, one fewer is one short of what a cell holds now; `every` on again keeps them all.
    every(app.root).click();
    app.pass(16);
    expect(app.host.state.value.orders.keep).toBe('all');
    step(app.root, 'Keep fewer walls').click();
    app.pass(16);
    expect(app.host.state.value.orders.keep).toBe(2);
    app.host.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 25, at: 16 });
    app.pass(16);
    // In focus the order is read, not set (ADR 0025, #386): the row stays with its bar and the number kept, and no −/+ pair and no `every`.
    expect(section(app.root)!.querySelectorAll('button')).toHaveLength(0);
    expect(section(app.root)!.querySelector('.tag')).toBeNull();
    expect(section(app.root)!.getAttribute('aria-label')).toMatch(/^Walls kept · 2 /);
    expect(text(section(app.root)!.querySelector('.count'))).toMatch(/^2 \/ \d$/);
  });
});

describe('push back on the map (spec 02, The tended hive, Push back)', () => {
  it('inks each cell of the front’s walls on its sides, full of what it can hold, and writes no count', () => {
    const app = play();
    const walls = mapMark(app.root, '[data-cell="1,0"] .walls');
    expect([walls?.getAttribute('data-full'), walls?.getAttribute('data-holds')]).toEqual(['3', '3']);
    // Three full walls: three sides inked thick in one path round the corners, none dotted, no scaffold.
    expect(walls!.querySelector('.wall')!.getAttribute('data-walls')).toBe('3');
    expect(walls!.querySelectorAll('.room, .scaffold')).toHaveLength(0);
    expect(text(walls)).toBe('');
    // The Heart is never struck: it has no walls.
    expect(mapMark(app.root, '[data-cell="0,0"] .walls')).toBeNull();
    // Her heart carries her alarm in ticks, none reached yet, and the time to her next husk.
    const alarm = mapMark(app.root, '[data-alarm]');
    expect(alarm?.getAttribute('data-alarm')).toBe('0');
    expect(alarm!.querySelectorAll('.tick')).toHaveLength(Number(alarm!.getAttribute('data-of')));
    expect(alarm!.querySelectorAll('.tick.reached')).toHaveLength(0);
    expect(text(mapMark(app.root, '.number.due'))).toBe('4:00');
  });

  it('draws a husk in flight as a dart on a dotted path, and a ring round the cell it flies at', () => {
    const app = play();
    app.host.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 25, at: 0 });
    // Her first husk leaves at 240 s; a second later it is in flight.
    app.pass(241_000);
    const husk = app.root.querySelector('svg.map [data-husk]');
    expect(husk).not.toBeNull();
    expect(app.host.state.value.husks.flying).toHaveLength(1);
    const { target, left } = app.host.state.value.husks.flying[0]!;
    expect(husk!.getAttribute('data-husk')).toBe(target);
    expect(husk!.getAttribute('data-left')).toBe(String(left));
    expect(husk!.querySelector('.dart')).not.toBeNull();
    expect(husk!.querySelector('.path')).not.toBeNull();
    expect(husk!.querySelector('.target')).not.toBeNull();
    // No word is written for it.
    expect(text(husk)).toBe('');
    // The time to the one after it is the map's to show in focus too, in her heart; the session's line counts the cells lost, and her alarm stays in the panel.
    expect(text(mapMark(app.root, '.number.due'))).toMatch(/^\d:\d\d$/);
    expect([...app.root.querySelectorAll('.session-line .changes .change')].map((l) => text(l))).toEqual(['0 gained', '0 lost']);
    expect(app.root.querySelector('.column .panel .alarm-row')).not.toBeNull();
  });

  it('flies each husk in one even motion, from her heart as it leaves to its cell as it lands, held by a pause (#400)', () => {
    const app = play();
    app.host.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 25, at: 0 });
    const husk = () => app.root.querySelector('svg.map [data-husk]');
    const along = () => Number(husk()?.getAttribute('data-along'));
    const dart = () => husk()!.querySelector('.dart')!;
    // Sent in the step that ends at 240 s: it leaves from her heart.
    app.pass(240_000);
    expect(along()).toBe(0);
    const sent = dart();
    // A quarter and three quarters into the next step it has moved on, by as much again: one even glide, not a step a second.
    app.pass(250);
    const quarter = along();
    app.pass(500);
    expect(quarter).toBeGreaterThan(0);
    expect(along()).toBeCloseTo(quarter * 3, 3);
    // The same dart, moved and not drawn anew.
    expect(dart()).toBe(sent);
    // Paused, it holds where it is.
    app.host.dispatch({ type: 'pause', at: 240_750 });
    app.pass(5_000);
    expect(along()).toBeCloseTo(quarter * 3, 3);
    app.host.dispatch({ type: 'resume', at: 245_750 });
    // It is drawn all the way to its cell in the step it lands, then gone.
    let last = along();
    while (husk()) {
      expect(along()).toBeGreaterThanOrEqual(last);
      last = along();
      app.pass(100);
    }
    expect(last).toBeGreaterThan(0.95);
  });

  it('places a husk where it stands at its step under reduced motion', () => {
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('reduce') }));
    try {
      const app = play();
      app.host.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 25, at: 0 });
      app.pass(240_000);
      app.pass(750);
      expect(app.root.querySelector('svg.map [data-husk]')?.getAttribute('data-along')).toBe('0.000');
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
